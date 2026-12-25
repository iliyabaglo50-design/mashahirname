(()=>{'use strict';
/* Reliable, direction-aware featured archive navigation. */
const grid=document.querySelector('#featuredPeople');
if(grid){
 const move=(step)=>{
  const cards=[...grid.querySelectorAll('.museum-slide')];
  if(!cards.length)return;
  const box=grid.getBoundingClientRect();
  const ordered=cards.map((el,i)=>({el,i,r:el.getBoundingClientRect()})).sort((a,b)=>b.r.left-a.r.left);
  let current=ordered.findIndex(x=>x.r.right<=box.right+8&&x.r.left<box.right);
  if(current<0)current=0;
  const target=ordered[Math.max(0,Math.min(ordered.length-1,current+step))];
  target?.el.scrollIntoView({behavior:'smooth',block:'nearest',inline:'start'});
 };
 const next=document.querySelector('#carouselNext'),prev=document.querySelector('#carouselPrev');
 if(next){const fresh=next.cloneNode(true);next.replaceWith(fresh);fresh.addEventListener('click',()=>move(1))}
 if(prev){const fresh=prev.cloneNode(true);prev.replaceWith(fresh);fresh.addEventListener('click',()=>move(-1))}
}
/* Make archive pagination resilient to touch/click bubbling and stale focus. */
document.addEventListener('click',event=>{
 const button=event.target.closest('.archive-page-btn[data-page]');
 if(!button||button.disabled)return;
 button.focus({preventScroll:true});
},{capture:true});
/* Never leave a broken portrait icon: retain the named fallback and mark it clearly. */
document.addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement))return;
 if(img.closest('.cc-portrait,.detail-portrait')){
  img.remove();
  const host=event.target.parentElement;
  if(host){host.classList.add('portrait-unavailable');host.setAttribute('aria-label','تصویر در دسترس نیست');}
 }
},true);
})();