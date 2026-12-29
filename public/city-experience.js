(()=>{'use strict';
const $=id=>document.getElementById(id);
const cities={
'همدان':{era:'هگمتانه و مادها · بازسازی آموزشی از شهر باستانی',style:'median',greeting:'درود! به هگمتانه خوش آمدید.',translation:'خوش آمدید! من راهنمای شما هستم. در این بازسازی، با ساختار شهر باستانی و زندگی روزمرهٔ آن آشنا می‌شوید.',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های باستانی فلات ایران',market:'در بازار هگمتانه، بازسازی آموزشی از دادوستد کالاهایی چون سفال، پارچه و محصولات کشاورزی را می‌بینید. جزئیات پوشش و معماری بر پایهٔ شواهد کلی دوره طراحی شده‌اند؛ چیدمان دقیق بازار ناشناخته است.'},
'بخارا':{era:'دوران شکوفایی راه ابریشم · بازسازی آموزشی شهر تاریخی',style:'bukhara',greeting:'Хуш омадед! Ба Бухоро хуш омадед.',translation:'خوش آمدید! به بخارا خوش آمدید. (زبان: تاجیکی/فارسی محلی؛ برگردان فارسی: خوش آمدید به بخارا.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های شهری آسیای مرکزی',market:'در بازار بخارا، با فضای کاروان‌سراها، دادوستد پارچه، سفال و ادویه و نقش شهر در شبکهٔ راه ابریشم آشنا می‌شوید.'},
'اسکندریه':{era:'دوران هلنیستی · بازسازی آموزشی شهر بندری',style:'alexandria',greeting:'أهلاً وسهلاً! مرحباً بك في الإسكندرية.',translation:'به اسکندریه خوش آمدید! (زبان: عربی؛ برگردان فارسی: خوش آمدید، ورودتان را گرامی می‌داریم.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های مصر هلنیستی',market:'بازار بندری اسکندریه در این بازسازی، محل رفت‌وآمد بازرگانان و مبادلهٔ کالاهای مدیترانه‌ای و مصری است. ترکیب فرهنگی شهر در دوره‌های مختلف تغییر می‌کرد.'},
'گرانادا':{era:'دوران نصریان · بازسازی آموزشی شهر اندلس',style:'granada',greeting:'مرحباً بكم في غرناطة!',translation:'به گرانادا خوش آمدید! (زبان: عربی؛ برگردان فارسی: به گرانادا خوش آمدید.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های دورهٔ نصریان در اندلس',market:'در بازار اندلسی، گذرگاه‌های باریک، دکان‌های کوچک، سفال، منسوجات و دادوستد روزانه را می‌بینید. این صحنه بازسازی تفسیری است، نه تصویر مستند یک خیابان مشخص.'},
'رم':{era:'دوران امپراتوری روم · بازسازی آموزشی شهر باستانی',style:'rome',greeting:'Salve! Salvē, ad urbem Rōmam!',translation:'درود! به شهر رم خوش آمدید. (زبان: لاتین؛ برگردان فارسی: سلام، به شهر رم خوش آمدید.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از تونیک و ردای رومی',market:'به بازار و میدان عمومی رم قدم بگذارید؛ جایی برای خریدوفروش، گفت‌وگو و شنیدن خبرهای شهر. معماری از الگوهای عمومی شهرسازی رومی الهام گرفته است.'}
};
let scene,camera,renderer,raf,clock,active=null,keys={},people=[],guide=null,marketGroup=null,started=false,drag=false,lastX=0,lastY=0,yaw=0,pitch=0,moveMode=true,resizeFn=null;
function mat(color,rough=.85){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function box(parent,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o}
function roof(parent,x,y,z,w,h,d,m,rot=0){const o=new THREE.Mesh(new THREE.ConeGeometry(w*.72,h,4),m);o.position.set(x,y,z);o.scale.set(1,1,d/w);o.rotation.y=Math.PI/4+rot;parent.add(o);return o}
function arch(parent,x,z,m){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);box(g,0,1.35,0,2.4,2.7,.35,m);const cut=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,2.8,24,1,true,0,Math.PI),mat(0x25231f));cut.rotation.z=Math.PI/2;cut.position.set(0,2.0,.2);g.add(cut);return g}
function person(parent,x,z,cloth,skin=0xb9825e,isGuide=false){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);const cm=mat(cloth),sm=mat(skin),dark=mat(0x352a22);const body=box(g,0,1.15,0,.62,1.05,.34,cm);const head=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),sm);head.position.y=1.88;g.add(head);box(g,0,.52,0,.5,.75,.32,cm);box(g,-.16,.13,0,.18,.26,.2,dark);box(g,.16,.13,0,.18,.26,.2,dark);if(isGuide){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.27,.3,.2,12),mat(0x7d4a2d));cap.position.y=2.12;g.add(cap);const sash=box(g,.25,1.3,.19,.12,.95,.08,mat(0xd9b47c));sash.rotation.z=-.22;}return g}
function buildCity(name){
const d=cities[name];scene=new THREE.Scene();const sky={median:0xb8c9ca,bukhara:0xc9c0a3,alexandria:0xa8cbd3,granada:0xc3b9a4,rome:0xbec9cb}[d.style];scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,35,105);
scene.add(new THREE.HemisphereLight(0xffefd7,0x59604a,2.0));const sun=new THREE.DirectionalLight(0xffe1b5,2.3);sun.position.set(-18,30,15);scene.add(sun);
const ground=mat(({median:0xb9a98b,bukhara:0xc6ad83,alexandria:0xd5c4a0,granada:0xb9a27e,rome:0x9c988b})[d.style]);box(scene,0,-.35,0,100,.5,100,ground);
const stone=mat(({median:0x9e8062,bukhara:0xc17f4b,alexandria:0xd7c49c,granada:0xc18a52,rome:0xb7aa94})[d.style]),light=mat(0xe4cda9),roofM=mat(({median:0x80634c,bukhara:0x4b8c83,alexandria:0x9b8064,granada:0x9d543a,rome:0x8e5140})[d.style]),wood=mat(0x67452f),cloth=mat(0x9a4930),green=mat(0x7c9360);
box(scene,0,.02,0,7,.08,80,mat(0xb7a58a));
for(let side of [-1,1])for(let i=0;i<8;i++){let z=-34+i*9,x=side*(8+(i%3)*1.5),w=5+(i%2),h=4+(i%3)*1.1;box(scene,x,h/2,z,w,h,5, i%2?stone:light);if(d.style==='rome'){roof(scene,x,h,z,w,1.8,5,roofM);for(let c=-1;c<=1;c++)box(scene,x+c*1.25,1.45,z+2.55,.28,2.9,.35,light)}else{roof(scene,x,h+.5,z,w,1.5,5,roofM);for(let c=-1;c<=1;c++)box(scene,x+c*1.45,1.2,z+2.55,.22,2.4,.28,wood)}}
if(d.style==='median'){for(let i=0;i<4;i++){const y=1+i*1.7;box(scene,-23,y,-14,10,1.4,9,stone);box(scene,23,y,-14,10,1.4,9,stone)}}
if(d.style==='bukhara'){for(let x of [-18,18]){const tower=new THREE.Mesh(new THREE.CylinderGeometry(1.3,.9,12,16),stone);tower.position.set(x,6,-18);scene.add(tower);const dome=new THREE.Mesh(new THREE.SphereGeometry(3,18,12,0,Math.PI*2,0,Math.PI/2),roofM);dome.position.set(x,12,-18);scene.add(dome)}}
if(d.style==='alexandria'){const tower=box(scene,-22,8,-20,7,16,7,light);roof(scene,-22,16,-20,7,3,7,roofM);for(let i=0;i<6;i++)box(scene,22,2,-28+i*5,1,4,1,light)}
if(d.style==='granada'){for(let z of [-18,-8]){const dome=new THREE.Mesh(new THREE.SphereGeometry(4,18,12,0,Math.PI*2,0,Math.PI/2),roofM);dome.position.set(-19,5,z);scene.add(dome)}for(let x=-3;x<=3;x+=3)arch(scene,x,-22,stone)}
if(d.style==='rome'){const col=new THREE.Mesh(new THREE.CylinderGeometry(8,8,2,32),stone);col.position.set(22,1,-20);scene.add(col);for(let i=0;i<12;i++){let a=i*Math.PI/6;box(scene,22+8*Math.cos(a),3,-20+8*Math.sin(a),.8,4,.8,light)}}
marketGroup=new THREE.Group();scene.add(marketGroup);for(let i=0;i<6;i++){const x=(i%2?1:-1)*(4.5+(i%3)*1.2),z=5+Math.floor(i/2)*7;box(marketGroup,x,1.2,z,2.5,2.4,2,wood);const canopy=box(marketGroup,x,2.55,z,3.2,.22,2.6,i%2?cloth:green);canopy.rotation.z=(i%2?.04:-.04);for(let j=0;j<3;j++){const goods=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),mat([0xb87943,0x829b65,0xd2a64e][j]));goods.position.set(x-0.7+j*.65,1.55,z-1.08);marketGroup.add(goods)}}
people=[];for(let i=0;i<12;i++){let p=person(scene,-3+(i%4)*2, -15+Math.floor(i/4)*9,[0x8e5337,0x667b56,0xb18a5c,0x6f647e][i%4]);p.userData={phase:i*.8,originX:p.position.x,originZ:p.position.z};people.push(p)}
guide=person(scene,1.8,3,({median:0x8b5134,bukhara:0x527b76,alexandria:0xb48b62,granada:0x76513b,rome:0x9a805d})[d.style],0xb9825e,true);
camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,180);camera.position.set(0,16,27);yaw=Math.PI;pitch=-.25;
renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;$('#cityStage').prepend(renderer.domElement);
clock=new THREE.Clock();started=false;const start=performance.now();function animate(){raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(!started){const t=Math.min(1,(performance.now()-start)/2600);camera.position.set(0,16-13*(t*t*(3-2*t)),27-17*t);camera.lookAt(0,1,0);if(t===1){started=true;showGreeting()}}else{let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);if(moveMode&&(forward||side)){const v=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const right=new THREE.Vector3(v.z,0,-v.x);camera.position.addScaledVector(v,forward*dt*7);camera.position.addScaledVector(right,side*dt*7);camera.position.x=THREE.MathUtils.clamp(camera.position.x,-29,29);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-36,35)}camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;people.forEach(p=>{p.userData.phase+=dt*.7;p.position.x=p.userData.originX+Math.sin(p.userData.phase)*1.6;p.position.z=p.userData.originZ+Math.cos(p.userData.phase*.7)*1.1})}renderer.render(scene,camera)}animate();
resizeFn=()=>{if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)};addEventListener('resize',resizeFn);
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointermove',e=>{if(!drag||!started)return;yaw-=(e.clientX-lastX)*.004;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.003,-1.1,.8);lastX=e.clientX;lastY=e.clientY});
}
function showGreeting(){const d=cities[active];$('cityGreeting').textContent=d.greeting;$('cityTranslation').textContent=d.translation;$('cityGuide').textContent=d.guide;$('cityDialog').classList.add('show')}
function interaction(type){const d=cities[active];$('cityDialog').classList.add('show');if(type==='market'){$('cityGreeting').textContent='بازار تاریخی '+active;$('cityTranslation').textContent=d.market;$('cityGuide').textContent='در این بخش، غرفه‌ها و رفت‌وآمد مردم را در بازسازی تعاملی ببینید.'}else showGreeting()}
function stop(){if(raf)cancelAnimationFrame(raf);raf=null;if(renderer){renderer.dispose();renderer.domElement.remove()}if(resizeFn)removeEventListener('resize',resizeFn);scene=null;camera=null;renderer=null;people=[]}
function open(name){if(!cities[name])name='همدان';active=name;window.selectedHistoryCity=name;$('cityGameTitle').textContent=name;$('cityGameEra').textContent=cities[name].era+' · بازسازی تفسیری';$('cityDialog').classList.remove('show');$('cityGame').classList.add('open');$('cityLoading').classList.remove('hide');stop();try{if(!window.THREE)throw new Error('three unavailable');buildCity(name);$('cityLoading').classList.add('hide')}catch(e){$('cityLoading').textContent='برای نمایش شهر، اتصال به کتابخانهٔ سه‌بعدی لازم است. صفحه را دوباره بارگذاری کنید.';console.error(e)}}
window.openHistoricalCity=open;
$('closeCityGame').addEventListener('click',()=>{$('cityGame').classList.remove('open');stop()});
$('cityContinue').addEventListener('click',()=>$('cityDialog').classList.remove('show'));
$('cityMarket').addEventListener('click',()=>interaction('market'));
$('cityGuideBtn').addEventListener('click',()=>interaction('guide'));
$('cityMoveBtn').addEventListener('click',()=>{moveMode=!moveMode;$('cityMoveBtn').classList.toggle('active',moveMode);$('cityHint').textContent=moveMode?'برای حرکت از کلیدهای W A S D یا کلیدهای جهت‌نما استفاده کنید. ماوس را بکشید تا اطراف را ببینید؛ برای بازار و راهنما از دکمه‌های پایین استفاده کنید.':'حرکت متوقف شد. برای ادامه، دکمهٔ حرکت آزاد را بزنید.'});
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&active)interaction('guide');if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()},{passive:false});
addEventListener('keyup',e=>keys[e.code]=false);
})();

const bindCityLaunch=()=>{
 const launch=document.getElementById('openCityGame');
 if(launch&&!launch.dataset.cityBound){
  launch.dataset.cityBound='1';
  launch.addEventListener('click',()=>{
   if(typeof window.openHistoricalCity==='function') window.openHistoricalCity(window.selectedHistoryCity||'همدان');
   else { const hint=document.getElementById('mapInfo'); if(hint) hint.textContent='محیط سه‌بعدی هنوز بارگذاری نشده است؛ صفحه را تازه‌سازی کنید.'; }
  });
 }
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bindCityLaunch);else bindCityLaunch();

