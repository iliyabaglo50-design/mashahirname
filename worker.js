const json = (data, status = 200, extraHeaders = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
    "access-control-allow-origin": "*",
    ...extraHeaders
  }
});

const textParam = (url, key, max = 100) => (url.searchParams.get(key) || "").trim().slice(0, max);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type"
      }});
    }
    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "mashahirnameh", database: Boolean(env.DB) });
    }
    if (!url.pathname.startsWith("/api/")) {
      // Resolve the homepage explicitly so the Worker never returns an empty root response.
      const assetRequest = url.pathname === "/"
        ? new Request(new URL("/index.html", request.url), request)
        : request;
      return env.ASSETS.fetch(assetRequest);
    }
    if (!["GET", "POST"].includes(request.method)) return json({ error: "Method not allowed" }, 405);
    if (!env.DB) return json({ error: "Database is not configured." }, 503);

    try {
      if (url.pathname === "/api/quiz/leaderboard" && request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT display_name AS name,score,total_questions,completed_at FROM quiz_attempts WHERE status='completed' AND date(completed_at)=date('now') ORDER BY score DESC,completed_at ASC LIMIT 2").all();
        return json(results, 200, { "cache-control": "no-store" });
      }
      if (url.pathname === "/api/quiz/attempts" && request.method === "POST") {
        let body;
        try { body = await request.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
        const sessionId = String(body.session_id || "").slice(0, 80);
        const action = String(body.action || "");
        const displayName = String(body.display_name || "ناشناس").trim().slice(0, 60) || "ناشناس";
        if (!/^[a-zA-Z0-9-]{12,80}$/.test(sessionId)) return json({ error: "Invalid session id" }, 400);
        if (action === "start") {
          await env.DB.prepare("INSERT INTO quiz_attempts (id,display_name,score,total_questions,status,started_at) VALUES (?, ?, 0, 8, 'started', datetime('now')) ON CONFLICT(id) DO UPDATE SET display_name=excluded.display_name").bind(sessionId,displayName).run();
          return json({ ok: true }, 201, { "cache-control": "no-store" });
        }
        if (action === "cancel") {
          await env.DB.prepare("DELETE FROM quiz_attempts WHERE id=? AND status='started'").bind(sessionId).run();
          return json({ ok: true, cancelled: true }, 200, { "cache-control": "no-store" });
        }
        if (action === "complete") {
          const score = Math.max(0,Math.min(27,Math.trunc(Number(body.score)||0)));
          const total = Math.max(1,Math.min(8,Math.trunc(Number(body.total_questions)||8)));
          const discipline = Math.max(0,Math.min(1,Number(body.discipline_bonus)||0));
          const answered = Math.max(0,Math.min(total,Math.trunc(Number(body.answered)||0)));
          const result = await env.DB.prepare("UPDATE quiz_attempts SET display_name=?,score=?,total_questions=?,answered_questions=?,discipline_bonus=?,status='completed',completed_at=datetime('now') WHERE id=? AND status='started'").bind(displayName,score,total,answered,discipline,sessionId).run();
          if (!result.meta?.changes) return json({ error: "Attempt not found or already completed" }, 409);
          return json({ ok: true }, 200, { "cache-control": "no-store" });
        }
        return json({ error: "Unsupported action" }, 400);
      }

      if (url.pathname === "/api/topics") {
        const { results } = await env.DB.prepare(
          "SELECT id,title,slug,description FROM topics ORDER BY title"
        ).all();
        return json(results);
      }

      if (url.pathname === "/api/people") {
        const q = textParam(url, "q", 100);
        const topic = textParam(url, "topic", 80);
        const limit = Math.max(1, Math.min(1000, Number(url.searchParams.get("limit")) || 300));
        const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
        const filters = `
          FROM people p
          LEFT JOIN topics t ON t.id=p.topic_id
          WHERE p.editorial_status='published'
            AND (?='' OR p.name_fa LIKE '%' || ? || '%'
                 OR p.name_en LIKE '%' || ? || '%'
                 OR p.summary LIKE '%' || ? || '%'
                 OR p.biography LIKE '%' || ? || '%')
            AND (?='' OR p.topic_id=? OR t.slug=? OR t.title=?)
        `;
        const [rows, count] = await Promise.all([
          env.DB.prepare(`
            SELECT p.id,p.name_fa,p.name_en,p.slug,p.era,p.birth_year,p.death_year,
                   p.region,p.summary,p.image_url,p.featured,
                   p.wikidata_id,p.biography_quality,p.source_language,
                   t.title AS topic,t.slug AS topic_slug
            ${filters}
            ORDER BY p.featured DESC,p.name_fa ASC
            LIMIT ? OFFSET ?
          `).bind(q,q,q,q,q,topic,topic,topic,topic,limit,offset).all(),
          env.DB.prepare(`SELECT COUNT(*) AS total ${filters}`).bind(q,q,q,q,q,topic,topic,topic,topic).first()
        ]);
        return json(rows.results, 200, {
          "x-total-count": String(count?.total || 0),
          "x-result-limit": String(limit),
          "x-result-offset": String(offset),
          "access-control-expose-headers": "x-total-count,x-result-limit,x-result-offset"
        });
      }

      if (url.pathname === "/api/events") {
        const q = textParam(url, "q", 100);
        const group = textParam(url, "group", 40).toLowerCase();
        let regionClause = "";
        if (group === "iran") regionClause = " AND (region LIKE '%ایران%' OR region LIKE '%Iran%' OR category LIKE '%ایران%')";
        if (group === "world") regionClause = " AND NOT (region LIKE '%ایران%' OR region LIKE '%Iran%')";
        const sql = `
          SELECT id,slug,title_fa,title_en,start_year,end_year,calendar,region,
                 category,summary,details
          FROM events
          WHERE editorial_status='published'
            AND (?='' OR title_fa LIKE '%' || ? || '%'
                 OR title_en LIKE '%' || ? || '%'
                 OR summary LIKE '%' || ? || '%')
          ${regionClause}
          ORDER BY start_year DESC
          LIMIT 300
        `;
        const { results } = await env.DB.prepare(sql).bind(q,q,q,q).all();
        return json(results);
      }

      const eventMatch = url.pathname.match(/^\/api\/events\/([a-z0-9-]+)$/);
      if (eventMatch) {
        const event = await env.DB.prepare(
          "SELECT * FROM events WHERE slug=? AND editorial_status='published'"
        ).bind(eventMatch[1]).first();
        if (!event) return json({ error: "Not found" }, 404);
        const [sources, media, people] = await Promise.all([
          env.DB.prepare("SELECT title,publisher,url,source_type FROM sources WHERE event_id=? ORDER BY source_type,title").bind(event.id).all(),
          env.DB.prepare("SELECT media_url,caption,credit,license,archive_url FROM media WHERE event_id=?").bind(event.id).all(),
          env.DB.prepare(`
            SELECT p.slug,p.name_fa,p.name_en,pe.role
            FROM person_events pe JOIN people p ON p.id=pe.person_id
            WHERE pe.event_id=? AND p.editorial_status='published'
            ORDER BY p.name_fa
          `).bind(event.id).all()
        ]);
        return json({ ...event, sources: sources.results, media: media.results, people: people.results });
      }

      const personMatch = url.pathname.match(/^\/api\/people\/([a-z0-9-]+)$/);
      if (personMatch) {
        const person = await env.DB.prepare(`
          SELECT p.*,t.title AS topic,t.slug AS topic_slug
          FROM people p LEFT JOIN topics t ON t.id=p.topic_id
          WHERE p.slug=? AND p.editorial_status='published'
        `).bind(personMatch[1]).first();
        if (!person) return json({ error: "Not found" }, 404);
        const [sources, events, media] = await Promise.all([
          env.DB.prepare("SELECT title,publisher,url,source_type FROM sources WHERE person_id=? ORDER BY source_type,title").bind(person.id).all(),
          env.DB.prepare(`
            SELECT e.start_year AS event_year,e.title_fa AS title,e.summary AS description,e.slug
            FROM person_events pe JOIN events e ON e.id=pe.event_id
            WHERE pe.person_id=? AND e.editorial_status='published'
            ORDER BY e.start_year
          `).bind(person.id).all(),
          env.DB.prepare("SELECT media_url,caption,credit,license,archive_url FROM media WHERE person_id=?").bind(person.id).all()
        ]);
        return json({ ...person, sources: sources.results, events: events.results, media: media.results });
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      return json({ error: "Data service temporarily unavailable." }, 500);
    }
  }
};
