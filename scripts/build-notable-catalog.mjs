import {writeFile,mkdir} from "node:fs/promises";
// This importer uses batched Wikipedia extracts and exponential backoff for rate limits.
const TARGET=300,UA="Mashahirnameh/1.0 public historical catalogue";
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function getJson(url,headers={},attempts=4){let last;for(let i=0;i<attempts;i++){try{const r=await fetch(url,{headers:{"user-agent":UA,...headers}});if(r.ok)return await r.json();const retry=Number(r.headers.get("retry-after"))||0;if(![429,500,502,503,504].includes(r.status))throw new Error("HTTP "+r.status);last=new Error("HTTP "+r.status);await wait(Math.max(retry*1000,Math.min(20000,2000*2**i)))}catch(e){last=e;if(i===attempts-1)break;await wait(Math.min(10000,1000*2**i))}}throw last||new Error("Request failed")}
const query=[
"SELECT ?person ?nameFa ?sitelinks WHERE {",
"?person wdt:P31 wd:Q5; wikibase:sitelinks ?sitelinks.",
"FILTER(?sitelinks >= 10)",
"SERVICE wikibase:label { bd:serviceParam wikibase:language \\"fa,en\\". ?person rdfs:label ?nameFa. }",
"} ORDER BY DESC(?sitelinks) LIMIT 1200"
].join("\\n");
console.log("Finding notable people through a compact Wikidata query…");
const sparql=await getJson("https://query.wikidata.org/sparql?query="+encodeURIComponent(query),{accept:"application/sparql-results+json"},5);
const val=(r,k)=>r[k]?.value||"",ids=[...new Set(sparql.results.bindings.map(row=>val(row,"person").split("/").pop()).filter(Boolean))],unique=new Map();
for(let i=0;i<ids.length;i+=40){
 const batch=ids.slice(i,i+40),params=new URLSearchParams({action:"wbgetentities",ids:batch.join("|"),props:"labels|descriptions|claims|sitelinks",languages:"fa|en",sitefilter:"fawiki|enwiki",format:"json"});
 const payload=await getJson("https://www.wikidata.org/w/api.php?"+params,{accept:"application/json"});
 for(const [qid,e] of Object.entries(payload.entities||{})){
  if(e.missing)continue;
  const claim=p=>e.claims?.[p]?.find(x=>x.mainsnak?.datavalue)?.mainsnak.datavalue.value;
  const fa=e.sitelinks?.fawiki?.title||"",en=e.sitelinks?.enwiki?.title||"";
  if(!fa&&!en)continue;
  const stamp=v=>v?.time||"";
  unique.set(qid,{qid,nameFa:e.labels?.fa?.value||"",nameEn:e.labels?.en?.value||"",descFa:e.descriptions?.fa?.value||"",descEn:e.descriptions?.en?.value||"",birth:stamp(claim("P569")),death:stamp(claim("P570")),image:claim("P18")||"",sitelinks:0,articleFa:fa?"https://fa.wikipedia.org/wiki/"+encodeURIComponent(fa.replace(/ /g,"_")):"",articleEn:en?"https://en.wikipedia.org/wiki/"+encodeURIComponent(en.replace(/ /g,"_")):""});
 }
 await wait(180);
}
const people=[...unique.values()].slice(0,TARGET);
if(people.length!==TARGET)throw new Error("Only "+people.length+" eligible profiles; expected "+TARGET+".");
const title=url=>{try{return decodeURIComponent(new URL(url).pathname.split("/wiki/")[1]||"").replace(/_/g," ")}catch{return""}};
async function extracts(lang,titles){const out=new Map();for(let i=0;i<titles.length;i+=25){const batch=titles.slice(i,i+25),p=new URLSearchParams({action:"query",prop:"extracts",explaintext:"1",exsectionformat:"plain",exchars:"11000",redirects:"1",titles:batch.join("|"),format:"json",formatversion:"2"}),data=await getJson("https://"+lang+".wikipedia.org/w/api.php?"+p,{accept:"application/json"});for(const x of data.query?.pages||[])if(x.extract)out.set(x.title,x.extract);await wait(300)}return out}
const faTitles=people.map(x=>title(x.articleFa)).filter(Boolean),enTitles=people.map(x=>title(x.articleEn)).filter(Boolean);
console.log("Fetching article extracts in batches…");
const [faText,enText]=await Promise.all([extracts("fa",faTitles),extracts("en",enTitles)]);
const year=x=>{const m=String(x||"").match(/^([+-]?\d{1,6})/);return m?Number(m[1]):null},fnum=n=>n==null?"":new Intl.NumberFormat("fa-IR").format(n);
const period=y=>y==null?"دورهٔ نامشخص":y<500?"دوران باستان":y<1500?"قرون میانه":y<1800?"سده‌های شانزدهم تا هجدهم":y<1900?"سدهٔ نوزدهم":y<2000?"سدهٔ بیستم":"سدهٔ بیست‌ویکم";
const topic=d=>{const s=String(d||"").toLowerCase();if(/scientist|physicist|chemist|mathematician|doctor|engineer|دانشمند|پزشک|ریاضی|فیزیک/.test(s))return"علم";if(/writer|poet|painter|artist|composer|musician|نویسنده|شاعر|هنرمند|موسیقی/.test(s))return"هنر";if(/politician|ruler|king|queen|president|monarch|سیاستمدار|پادشاه|حاکم/.test(s))return"سیاست";if(/philosopher|theologian|thinker|فیلسوف|متفکر|عارف/.test(s))return"اندیشه";if(/religious|cleric|saint|prophet|روحانی|دینی/.test(s))return"دین";return"تاریخ"};
const sql=v=>v==null?"NULL":"'"+String(v).replace(/'/g,"''")+"'",num=v=>Number.isFinite(v)?String(v):"NULL";
const records=people.map(x=>{const ft=title(x.articleFa),et=title(x.articleEn),desc=x.descFa||x.descEn||"",fb=faText.get(ft)||"",eb=enText.get(et)||"",bio=fb||eb||desc||"این مدخل برای تکمیل زندگی‌نامه به بررسی تحریریه نیاز دارد.",birth=year(x.birth),death=year(x.death),image=x.image?"https://commons.wikimedia.org/wiki/Special:FilePath/"+encodeURIComponent(x.image):"",article=fb?"https://fa.wikipedia.org/wiki/"+encodeURIComponent(ft.replace(/ /g,"_")):eb?"https://en.wikipedia.org/wiki/"+encodeURIComponent(et.replace(/ /g,"_")):"https://www.wikidata.org/wiki/"+x.qid;return{id:"wd-"+x.qid.toLowerCase(),wikidataId:x.qid,name:x.nameFa||x.nameEn||x.qid,en:x.nameEn||"",years:(birth==null?"؟":fnum(birth))+" – "+(death==null?"؟":fnum(death)),period:period(birth),topic:topic(desc),area:desc||"شخصیت تاریخی",image,summary:desc||bio.slice(0,360),bio,events:[...(birth==null?[]:[[fnum(birth),"تولد؛ تاریخ ثبت‌شده در ویکی‌داده"]]),...(death==null?[]:[[fnum(death),"درگذشت؛ تاریخ ثبت‌شده در ویکی‌داده"]])],sources:[[fb?"ویکی‌پدیای فارسی":eb?"ویکی‌پدیای انگلیسی":"Wikidata",article],["Wikidata · "+x.qid,"https://www.wikidata.org/wiki/"+x.qid]],sourceLanguage:fb?"fa":eb?"en":"none",biographyQuality:bio.length>3500?"source-extract-needs-editorial-review":"short-source-needs-expansion",birthYear:birth,deathYear:death}});
if(records.length!==TARGET||new Set(records.map(x=>x.wikidataId)).size!==TARGET)throw new Error("Catalogue count/uniqueness check failed.");
await mkdir("public",{recursive:true});await mkdir("migrations",{recursive:true});
await writeFile("public/catalog-300.js","/* 300 source-linked profiles; editorial review required. */\nwindow.MUSEUM_CATALOG="+JSON.stringify(records)+";\n");
const topics={"علم":"science","هنر":"arts","سیاست":"politics","اندیشه":"thought","دین":"religion","تاریخ":"history"},lines=["-- Exactly 300 source-linked people; review imported biographies before final publication."];
for(const p of records){lines.push("INSERT OR IGNORE INTO people (slug,name_fa,name_en,birth_year,death_year,era,summary,biography,image_url,topic_id,featured,editorial_status,wikidata_id,biography_quality,source_language) VALUES ("+[sql(p.id),sql(p.name),sql(p.en),num(p.birthYear),num(p.deathYear),sql(p.period),sql(p.summary),sql(p.bio),sql(p.image),sql(topics[p.topic]||"history"),"0","'published'",sql(p.wikidataId),sql(p.biographyQuality),sql(p.sourceLanguage)].join(",")+");");for(const [t,u]of p.sources)lines.push("INSERT INTO sources (person_id,title,publisher,url,source_type) SELECT id,"+sql(t)+",'Wikimedia / Wikidata',"+sql(u)+",'secondary' FROM people WHERE slug="+sql(p.id)+" AND NOT EXISTS (SELECT 1 FROM sources WHERE person_id=people.id AND url="+sql(u)+");")}
await writeFile("migrations/0005_seed_catalog_300.sql",lines.join("\n")+"\n");console.log("Generated exactly 300 unique sourced profiles.");
