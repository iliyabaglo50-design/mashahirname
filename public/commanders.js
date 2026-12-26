(()=>{'use strict';
const data=window.MSH_COMMANDERS||[],$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const grid=$('#commanderGrid'),search=$('#commanderSearch'),branch=$('#branchFilter'),sort=$('#sortFilter'),count=$('#commanderCount'),detail=$('#commanderDetail');
let active=null;
const portraitCache=new Map();
// تصاویر این دو پرونده به‌دلیل اشتباه بودن انتساب، عمداً نمایش داده نمی‌شوند.
const portraitsDisabled=new Set(['علی هاشمی','عبدالله اسکندری']);
function portraitFor(name){
 if(portraitsDisabled.has(name))return Promise.resolve(null);
 if(portraitCache.has(name))return portraitCache.get(name);
 const task=(async()=>{
  try{
   const r=await fetch('https://fa.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(name),{headers:{Accept:'application/json'}});
   if(!r.ok)return null;const d=await r.json();return d?.thumbnail?.source||null;
  }catch{return null}
 })();
 portraitCache.set(name,task);return task;
}
function hydratePortraits(root=document){
 root.querySelectorAll('[data-portrait-name]').forEach(async el=>{
  const name=el.dataset.portraitName,src=await portraitFor(name);
  if(src&&!el.querySelector('img')){
   const img=document.createElement('img');img.src=src;img.alt='پرترهٔ '+name;img.loading='lazy';img.decoding='async';img.fetchPriority='low';
   img.onerror=()=>{img.remove();el.classList.add('portrait-unavailable')};el.prepend(img);
  }
 });
}
function render(){let q=(search.value||'').trim().toLowerCase(),b=branch.value,items=data.filter(p=>(!q||[p.name,p.branch,p.rank,p.place,p.years].join(' ').toLowerCase().includes(q))&&(!b||p.branch===b));if(sort.value==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'fa'));else if(sort.value==='date')items.sort((a,b)=>a.years.localeCompare(b.years,'fa'));count.textContent=items.length.toLocaleString('fa-IR')+' پرونده از '+data.length.toLocaleString('fa-IR')+' پروندهٔ ثبت‌شده';grid.innerHTML=items.map((p,i)=>'<button class="commander-card" data-id="'+esc(p.id)+'"><span class="cc-portrait" data-portrait-name="'+esc(p.name)+'"><span>'+esc(p.name.slice(0,1))+'</span></span><span class="cc-number">'+String(i+1).padStart(2,'0')+'</span><span class="cc-overline">'+esc(p.branch)+'</span><strong>'+esc(p.name)+'</strong><span class="cc-meta">'+esc(p.years)+' · '+esc(p.rank)+'</span><span class="cc-arrow">↗</span></button>').join('')||'<p class="empty-state">نتیجه‌ای پیدا نشد.</p>';hydratePortraits(grid)}
function show(p){active=p;detail.hidden=false;detail.innerHTML='<div class="detail-top"><div class="detail-portrait" data-portrait-name="'+esc(p.name)+'"><span>'+esc(p.name.slice(0,1))+'</span></div><div><div class="eyebrow">ARCHIVE FILE · '+esc(p.branch)+'</div><h2>'+esc(p.name)+'</h2><p>'+esc(p.years)+' · '+esc(p.rank)+'</p></div><button id="closeCommander" class="close-detail" aria-label="بستن">×</button></div><div class="detail-facts"><span><small>تاریخ شهادت</small><b>'+esc(p.death)+'</b></span><span><small>محل</small><b>'+esc(p.place)+'</b></span></div><h3>زندگی‌نامه</h3><div class="long-bio">'+p.bio.split('\n\n').map(x=>'<p>'+esc(x)+'</p>').join('')+'</div><section class="quote-block"><div class="eyebrow">DOCUMENTED WORDS</div><h3>جملات و گفتارها</h3><p>'+(p.quote?'<q>'+esc(p.quote)+'</q>':esc(p.quoteNote||'در انتظار تطبیق با سند اولیه.'))+'</p></section><section class="source-block"><h3>منابع و مطالعهٔ بیشتر</h3><ul>'+p.sources.map(s=>'<li><a href="'+esc(s[1])+'" target="_blank" rel="noopener">'+esc(s[0])+' ↗</a></li>').join('')+'</ul></section>';hydratePortraits(detail);detail.scrollIntoView({behavior:'smooth',block:'start'});$('#closeCommander').onclick=()=>{detail.hidden=true;active=null}}
grid.addEventListener('click',e=>{let b=e.target.closest('[data-id]');if(b){let p=data.find(x=>x.id===b.dataset.id);if(p)show(p)}});search.addEventListener('input',render);branch.addEventListener('change',render);sort.addEventListener('change',render);
$('#copyCommanderLink')?.addEventListener('click',()=>{if(!active)return;navigator.clipboard?.writeText(location.href.split('#')[0]+'#'+active.id).then(()=>alert('شناسهٔ پرونده کپی شد.'))});
render();const heroCount=$('#commanderTotalHero');if(heroCount)heroCount.textContent=data.length.toLocaleString('fa-IR');if(location.hash){const target=data.find(p=>p.id===location.hash.slice(1));if(target)setTimeout(()=>show(target),150)}
})();