/**
 * Build exactly 1,000 sourced historical profiles.
 * Metadata: Wikidata. Biographical text: Persian Wikipedia, English fallback.
 * Generated text is source-derived and flagged for editorial review.
 */
import { writeFile, mkdir } from "node:fs/promises";

const TARGET = 1000;
const USER_AGENT = "Mashahirnameh/1.0 (historical research catalogue)";
const query = [
  'SELECT ?person ?personLabel ?personDescription ?birth ?death ?image ?sitelinks WHERE {',
  ' ?person wdt:P31 wd:Q5; wikibase:sitelinks ?sitelinks. FILTER(?sitelinks >= 20)',
  ' OPTIONAL { ?person wdt:P569 ?birth. } OPTIONAL { ?person wdt:P570 ?death. }',
  ' OPTIONAL { ?person wdt:P18 ?image. }',
  ' SERVICE wikibase:label { bd:serviceParam wikibase:language "fa,en". }',
  '} ORDER BY DESC(?sitelinks) LIMIT 3000'
].join("\n");

async function getJson(url, headers = {}, attempts = 4) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": USER_AGENT, ...headers } });
      if (!response.ok) throw new Error("HTTP " + response.status);
      return await response.json();
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 1200 * (attempt + 1)));
    }
  }
  throw lastError;
}
const yearOf = value => {
  const match = String(value || "").match(/^([+-]?\d{1,6})/);
  return match ? Number(match[1]) : null;
};
const fa = value => value == null ? "" : new Intl.NumberFormat("fa-IR").format(value);
const periodOf = year => year == null ? "دورهٔ نامشخص" : year < 500 ? "دوران باستان" : year < 1500 ? "قرون میانه" : year < 1800 ? "سده‌های شانزدهم تا هجدهم" : year < 1900 ? "سدهٔ نوزدهم" : year < 2000 ? "سدهٔ بیستم" : "سدهٔ بیست‌ویکم";
const topicOf = text => {
  const s = String(text).toLowerCase();
  if (/scientist|physicist|chemist|mathematician|doctor|engineer|دانشمند|پزشک|ریاضی|فیزیک/.test(s)) return "علم";
  if (/writer|poet|painter|artist|composer|musician|نویسنده|شاعر|هنرمند|موسیقی/.test(s)) return "هنر";
  if (/politician|ruler|king|queen|president|monarch|سیاستمدار|پادشاه|حاکم/.test(s)) return "سیاست";
  if (/philosopher|theologian|thinker|فیلسوف|متفکر|عارف/.test(s)) return "اندیشه";
  if (/religious|cleric|saint|prophet|روحانی|دینی/.test(s)) return "دین";
  return "تاریخ";
};
const sqlString = value => value == null ? "NULL" : "'" + String(value).replace(/'/g, "''") + "'";
const sqlNumber = value => Number.isFinite(value) ? String(value) : "NULL";
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function pool(items, size, fn) {
  const result = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      result[i] = await fn(items[i]);
      await wait(140);
    }
  }));
  return result;
}
function claimValue(entity, property) {
  const claim = entity.claims && entity.claims[property] && entity.claims[property][0];
  return claim && claim.mainsnak && claim.mainsnak.datavalue && claim.mainsnak.datavalue.value;
}
async function extract(lang, title) {
  if (!title) return "";
  const params = new URLSearchParams({
    action: "query", prop: "extracts", explaintext: "1", exsectionformat: "plain",
    exchars: "6500", redirects: "1", titles: title, format: "json", formatversion: "2"
  });
  const data = await getJson("https://" + lang + ".wikipedia.org/w/api.php?" + params, { accept: "application/json" });
  return data.query && data.query.pages && data.query.pages[0] && data.query.pages[0].extract || "";
}
async function biography(entity) {
  const faTitle = entity.sitelinks && entity.sitelinks.fawiki && entity.sitelinks.fawiki.title || "";
  const enTitle = entity.sitelinks && entity.sitelinks.enwiki && entity.sitelinks.enwiki.title || "";
  if (faTitle) {
    try {
      const text = await extract("fa", faTitle);
      if (text) return { text, language: "fa", title: faTitle, site: "https://fa.wikipedia.org/wiki/" };
    } catch {}
  }
  if (enTitle) {
    try {
      const text = await extract("en", enTitle);
      if (text) return { text, language: "en", title: enTitle, site: "https://en.wikipedia.org/wiki/" };
    } catch {}
  }
  return { text: "", language: "none", title: "", site: "" };
}

const sparql = await getJson("https://query-next.wikidata.org/sparql?query=" + encodeURIComponent(query), { accept: "application/sparql-results+json" });
const qids = [...new Set((sparql.results && sparql.results.bindings || []).map(row => row.person.value.split("/").pop()))];
const qidRank = new Map(qids.map((qid, index) => [qid, index]));
const entities = {};
for (let i = 0; i < qids.length; i += 50) {
  const ids = qids.slice(i, i + 50).join("|");
  const params = new URLSearchParams({
    action: "wbgetentities", ids, props: "labels|descriptions|sitelinks|claims",
    languages: "fa|en", format: "json"
  });
  const batch = await getJson("https://www.wikidata.org/w/api.php?" + params, { accept: "application/json" });
  Object.assign(entities, batch.entities || {});
  await wait(250);
}
const candidates = Object.values(entities)
  .filter(e => e.sitelinks && (e.sitelinks.fawiki || e.sitelinks.enwiki))
  .sort((a,b) => (qidRank.get(a.id) ?? 99999) - (qidRank.get(b.id) ?? 99999));
const selected = candidates.slice(0, TARGET);
if (selected.length !== TARGET) throw new Error("Expected 1,000 people with a Persian or English Wikipedia page; received " + selected.length + ".");

console.log("Fetching long-form source extracts for " + selected.length + " people…");
const records = await pool(selected, 5, async entity => {
  const wiki = await biography(entity);
  const qid = entity.id;
  const nameFa = entity.labels?.fa?.value || "";
  const nameEn = entity.labels?.en?.value || "";
  const description = entity.descriptions?.fa?.value || entity.descriptions?.en?.value || "";
  const birthValue = claimValue(entity, "P569");
  const deathValue = claimValue(entity, "P570");
  const birth = yearOf(birthValue && birthValue.time);
  const death = yearOf(deathValue && deathValue.time);
  const imageValue = claimValue(entity, "P18");
  const image = typeof imageValue === "string" ? "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(imageValue) : "";
  const name = nameFa || nameEn || qid;
  const biography = wiki.text || description || "این مدخل برای تکمیل زندگی‌نامه به بررسی تحریریه نیاز دارد.";
  const summary = description || biography.slice(0, 360);
  const article = wiki.title ? wiki.site + encodeURIComponent(wiki.title.replace(/ /g, "_")) : "https://www.wikidata.org/wiki/" + qid;
  const events = [];
  if (birth != null) events.push([fa(birth), "تولد؛ تاریخ ثبت‌شده در ویکی‌داده"]);
  if (death != null) events.push([fa(death), "درگذشت؛ تاریخ ثبت‌شده در ویکی‌داده"]);
  return {
    id: "wd-" + qid.toLowerCase(), wikidataId: qid, name, en: nameEn,
    years: (birth == null ? "؟" : fa(birth)) + " – " + (death == null ? "؟" : fa(death)),
    period: periodOf(birth), topic: topicOf(description), area: description || "شخصیت تاریخی",
    image, summary, bio: biography, events,
    sources: [[wiki.language === "fa" ? "ویکی‌پدیای فارسی" : wiki.language === "en" ? "ویکی‌پدیای انگلیسی" : "Wikidata", article], ["Wikidata · " + qid, "https://www.wikidata.org/wiki/" + qid]],
    sourceLanguage: wiki.language,
    biographyQuality: wiki.text.length > 700 ? "source-extract-needs-editorial-review" : "short-source-needs-expansion",
    birthYear: birth, deathYear: death
  };
});

await mkdir("public", { recursive: true });
await mkdir("migrations", { recursive: true });
await writeFile("public/catalog-1000.js", "/* Generated catalogue; source-derived biographies require editorial review. */\nwindow.MUSEUM_CATALOG=" + JSON.stringify(records) + ";\n", "utf8");

const statements = [
  "-- Generated 1,000-person catalogue. Source-derived biographies require editorial review.",
  "-- Metadata from Wikidata; Wikipedia extracts are CC BY-SA and retain article links."
];
const topicIds = { "علم":"science", "هنر":"arts", "سیاست":"politics", "اندیشه":"thought", "دین":"religion", "تاریخ":"history" };
for (const p of records) {
  const topic = topicIds[p.topic] || "history";
  statements.push("INSERT OR IGNORE INTO people (slug,name_fa,name_en,birth_year,death_year,era,summary,biography,image_url,topic_id,featured,editorial_status,wikidata_id,biography_quality,source_language) VALUES (" +
    [sqlString(p.id),sqlString(p.name),sqlString(p.en),sqlNumber(p.birthYear),sqlNumber(p.deathYear),sqlString(p.period),sqlString(p.summary),sqlString(p.bio),sqlString(p.image),sqlString(topic),"0","'published'",sqlString(p.wikidataId),sqlString(p.biographyQuality),sqlString(p.sourceLanguage)].join(",") + ");");
  for (const source of p.sources) {
    statements.push("INSERT INTO sources (person_id,title,publisher,url,source_type) SELECT id," + sqlString(source[0]) + ",'Wikimedia / Wikidata'," + sqlString(source[1]) + ",'secondary' FROM people WHERE slug=" + sqlString(p.id) + " AND NOT EXISTS (SELECT 1 FROM sources WHERE person_id=people.id AND url=" + sqlString(source[1]) + ");");
  }
}
await writeFile("migrations/0004_seed_catalog_1000.sql", statements.join("\n") + "\n", "utf8");
console.log("Wrote 1,000 profiles to public/catalog-1000.js and migrations/0004_seed_catalog_1000.sql");
