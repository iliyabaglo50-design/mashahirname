(()=>{'use strict';
const fallback=new URL('museum-art.svg',document.baseURI).href;
function prepare(img){if(!(img instanceof HTMLImageElement))return;img.decoding='async';if(!img.hasAttribute('loading'))img.loading='lazy';if(img.loading==='lazy')img.fetchPriority='low';}
document.querySelectorAll('img').forEach(prepare);
document.addEventListener('error',event=>{const img=event.target;if(!(img instanceof HTMLImageElement)||img.dataset.fallbackApplied)return;img.dataset.fallbackApplied='1';img.src=fallback;img.classList.add('image-fallback');},true);
document.addEventListener('load',event=>{if(event.target instanceof HTMLImageElement)prepare(event.target)},true);
if('MutationObserver'in window){const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node instanceof HTMLImageElement)prepare(node);else if(node.querySelectorAll)node.querySelectorAll('img').forEach(prepare)})));observer.observe(document.documentElement,{childList:true,subtree:true});}
})();