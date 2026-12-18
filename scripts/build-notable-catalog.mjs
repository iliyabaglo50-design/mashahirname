/**
 * Build a sourced 1,000-person catalogue from Wikidata and Wikipedia.
 * Run: node scripts/build-notable-catalog.mjs
 * Imported biographies retain source links and are flagged for editorial review.
 */
import { writeFile, mkdir } from "node:fs/promises";

const TARGET = 1000;
const USER_AGENT = "Mashahirnameh/1.0 historical catalogue builder";
const query = [
  'SELECT ?person ?nameFa ?nameEn ?descFa ?descEn ?birth ?death ?image ?sitelinks ?articleFa ?articleEn WHERE {',
  ' ?person wdt:P31 wd:Q5; wikibase:sitelinks ?sitelinks. FILTER(?sitelinks >= 20)',
  ' OPTIONAL { ?person rdfs:label ?nameFa. FILTER(LANG(?nameFa)="fa") }',
  ' OPTIONAL { ?person rdfs:label ?nameEn. FILTER(LANG(?nameEn)="en") }',
  ' OPTIONAL { ?person schema:description ?descFa. FILTER(LANG(?descFa)="fa") }',
  ' OPTIONAL { ?person schema:description ?descEn. FILTER(LANG(?descEn)="en") }',
  ' OPTIONAL { ?person wdt:P569 ?birth. } OPTIONAL { ?person wdt:P570 ?death. }',
  ' OPTIONAL { ?person wdt:P18 ?image. }',
  ' OPTIONAL { ?articleFa schema:about ?person; schema:isPartOf <https://fa.wikipedia.org/>. }',
  ' OPTIONAL { ?articleEn schema:about ?person; schema:isPartOf <https://en.wikipedia.org/>. }',
  ' FILTER(BOUND(?articleFa) || BOUND(?articleEn))',
  '} ORDER BY DESC(?sitelinks) LIMIT 5000'
].join("\n");

const value = (row, key) => row[key] && row[key].value || "";
const yearOf = value => {
  const match = String(value).match(/^([+-]?\d{1,6})/);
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
const wikiTitle = url => {
  try { return decodeURIComponent(new URL(url).pathname.split("/").pop().replace(/_/g, " ")); }
  catch { return ""; }
};
async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT, ...headers } });
  if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
  return response.json();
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
async function getBiography(row) {
  const faTitle = wikiTitle(row.articleFa);
  const enTitle = wikiTitle(row.articleEn);
  if (faTitle) {
    try { const text = await extract("fa", faTitle); if (text) return { text, language: "fa" }; } catch {}
  }
  if (enTitle) {
    try { const text = await extract("en", enTitle); if (text) return { text, language: "en" }; } catch {}
  }
  return { text: "", language: "none" };
}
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
const sqlString = value => value == null ? "NULL" : "'" + String(value).replace(/'/g, "''") + "'";
const sqlNumber = value => Number.isFinite(value) ? String(value) : "NULL";

const sparql = await getJson("https://query.wikidata.org/sparql?query=" + encodeURIComponent(query), { accept: "application/sparql-results+json" });
const unique = new Map();
for (const row of sparql.results.bindings) {
  const qid = value(row, "person").split("/").pop();
  if (!qid) continue;
  const item = unique.get(qid) || { qid };
  ["nameFa","nameEn","descFa","descEn","birth","death","image","sitelinks","articleFa","articleEn"].forEach(k => {
    if (!item[k] && row[k]) item[k] = row[k].value;
  });
  unique.set(qid, item);
}
const candidates = Array.from(unique.values()).filter(x => x.articleFa || x.articleEn)
  .sort((a,b) => Number(b.sitelinks || 0) - Number(a.sitelinks || 0)).slice(0, TARGET);
if (candidates.length !== TARGET) throw new Error("Expected exactly 1,000 unique profiles; received " + candidates.length + ". No partial output written.");

console.log("Fetching sourced biographies for " + candidates.length + " people…");
const records = await pool(candidates, 5, async row => {
  const wiki = await getBiography(row);
  const birth = yearOf(row.birth);
  const death = yearOf(row.death);
  const name = row.nameFa || row.nameEn || row.qid;
  const description = row.descFa || row.descEn || "";
  const article = row.articleFa || row.articleEn;
  const biography = wiki.text || description || "این مدخل برای تکمیل زندگی‌نامه به بررسی تحریریه نیاز دارد.";
  const summary = description || biography.slice(0, 360);
  const topic = topicOf(description + " " + (row.descEn || ""));
  const events = [];
  if (birth != null) events.push([fa(birth), "تولد؛ تاریخ ثبت‌شده در ویکی‌داده"]);
  if (death != null) events.push([fa(death), "درگذشت؛ تاریخ ثبت‌شده در ویکی‌داده"]);
  return {
    id: "wd-" + row.qid.toLowerCase(), wikidataId: row.qid, name, en: row.nameEn || "",
    years: (birth == null ? "؟" : fa(birth)) + " – " + (death == null ? "؟" : fa(death)),
    period: periodOf(birth), topic, area: description || row.descEn || "شخصیت تاریخی",
    image: row.image || "", summary, bio: biography, events,
    sources: [[row.articleFa ? "ویکی‌پدیای فارسی" : "ویکی‌پدیای انگلیسی", article], ["Wikidata · " + row.qid, "https://www.wikidata.org/wiki/" + row.qid]],
    sourceLanguage: wiki.language,
    biographyQuality: wiki.text.length > 700 ? "source-extract-needs-editorial-review" : "short-source-needs-expansion",
    birthYear: birth, deathYear: death
  };
});

await mkdir("public", { recursive: true });
await mkdir("migrations", { recursive: true });
await writeFile("public/catalog-1000.js", "/* Generated catalogue; source-derived biographies require editorial review. */\\nwindow.MUSEUM_CATALOG=" + JSON.stringify(records) + ";\\n", "utf8");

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
await writeFile("migrations/0004_seed_catalog_1000.sql", statements.join("\\n") + "\\n", "utf8");
console.log("Wrote 1,000 profiles to public/catalog-1000.js and migrations/0004_seed_catalog_1000.sql");
