(()=>{'use strict';
const $=id=>document.getElementById(id);
const cities={
'همدان':{era:'هگمتانه و مادها · بازسازی آموزشی از شهر باستانی',style:'median',greeting:'درود! به هگمتانه خوش آمدید.',translation:'خوش آمدید! من راهنمای شما هستم. در این بازسازی، با ساختار شهر باستانی و زندگی روزمرهٔ آن آشنا می‌شوید.',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های باستانی فلات ایران',market:'در بازار هگمتانه، بازسازی آموزشی از دادوستد کالاهایی چون سفال، پارچه و محصولات کشاورزی را می‌بینید. جزئیات پوشش و معماری بر پایهٔ شواهد کلی دوره طراحی شده‌اند؛ چیدمان دقیق بازار ناشناخته است.'},
'بخارا':{era:'دوران شکوفایی راه ابریشم · بازسازی آموزشی شهر تاریخی',style:'bukhara',greeting:'Хуш омадед! Ба Бухоро хуш омадед.',translation:'خوش آمدید! به بخارا خوش آمدید. (زبان: تاجیکی/فارسی محلی؛ برگردان فارسی: خوش آمدید به بخارا.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های شهری آسیای مرکزی',market:'در بازار بخارا، با فضای کاروان‌سراها، دادوستد پارچه، سفال و ادویه و نقش شهر در شبکهٔ راه ابریشم آشنا می‌شوید.'},
'اسکندریه':{era:'دوران هلنیستی · بازسازی آموزشی شهر بندری',style:'alexandria',greeting:'أهلاً وسهلاً! مرحباً بك في الإسكندرية.',translation:'به اسکندریه خوش آمدید! (زبان: عربی؛ برگردان فارسی: خوش آمدید، ورودتان را گرامی می‌داریم.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های مصر هلنیستی',market:'بازار بندری اسکندریه در این بازسازی، محل رفت‌وآمد بازرگانان و مبادلهٔ کالاهای مدیترانه‌ای و مصری است. ترکیب فرهنگی شهر در دوره‌های مختلف تغییر می‌کرد.'},
'گرانادا':{era:'دوران نصریان · بازسازی آموزشی شهر اندلس',style:'granada',greeting:'مرحباً بكم في غرناطة!',translation:'به گرانادا خوش آمدید! (زبان: عربی؛ برگردان فارسی: به گرانادا خوش آمدید.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از جامه‌های دورهٔ نصریان در اندلس',market:'در بازار اندلسی، گذرگاه‌های باریک، دکان‌های کوچک، سفال، منسوجات و دادوستد روزانه را می‌بینید. این صحنه بازسازی تفسیری است، نه تصویر مستند یک خیابان مشخص.'},
'رم':{era:'دوران امپراتوری روم · بازسازی آموزشی شهر باستانی',style:'rome',greeting:'Salve! Salvē, ad urbem Rōmam!',translation:'درود! به شهر رم خوش آمدید. (زبان: لاتین؛ برگردان فارسی: سلام، به شهر رم خوش آمدید.)',guide:'راهنمای محلی · پوشش الهام‌گرفته از تونیک و ردای رومی',market:'به بازار و میدان عمومی رم قدم بگذارید؛ جایی برای خریدوفروش، گفت‌وگو و شنیدن خبرهای شهر. معماری از الگوهای عمومی شهرسازی رومی الهام گرفته است.'}
};
let scene,camera,renderer,raf,clock,active=null,keys={},people=[],guide=null,marketGroup=null,started=false,drag=false,lastX=0,lastY=0,yaw=0,pitch=0,moveMode=true,resizeFn=null,lanternLights=[],dust=null,walkVelocity=null,cityTime=0,jumpVelocity=0,onGround=true,landmarkFallback=null,modelLoader=null;
function mat(color,rough=.85){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function box(parent,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o}
function roof(parent,x,y,z,w,h,d,m,rot=0){const o=new THREE.Mesh(new THREE.ConeGeometry(w*.72,h,4),m);o.position.set(x,y,z);o.scale.set(1,1,d/w);o.rotation.y=Math.PI/4+rot;parent.add(o);return o}
function arch(parent,x,z,m){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);box(g,0,1.35,0,2.4,2.7,.35,m);const cut=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,2.8,24,1,true,0,Math.PI),mat(0x25231f));cut.rotation.z=Math.PI/2;cut.position.set(0,2.0,.2);g.add(cut);return g}
function limb(parent,a,b,r1,r2,m){const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),10),m);mesh.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());parent.add(mesh);return mesh}
function person(parent,x,z,cloth,skin=0xb9825e,isGuide=false){
 const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);
 const cm=mat(cloth,.94),sm=mat(skin,.78),dark=mat(0x30251e),leather=mat(0x59402d),trim=mat(isGuide?0xd6b36f:0x9d805b),hair=mat(0x30251e);
 const robe=new THREE.Mesh(new THREE.CylinderGeometry(.39,.55,1.38,14,1),cm);robe.position.y=1.02;g.add(robe);
 const belt= new THREE.Mesh(new THREE.CylinderGeometry(.405,.405,.09,14),trim);belt.position.y=1.15;g.add(belt);
 const neck=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.2,10),sm);neck.position.y=1.78;g.add(neck);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,20,16),sm);head.position.set(0,1.98,0);head.scale.set(.9,1.12,.88);g.add(head);
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),sm);nose.position.set(0,1.98,.205);nose.scale.set(.65,1.2,.7);g.add(nose);
 const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.24,16,10,0,Math.PI*2,0,Math.PI/2),hair);hairCap.position.y=2.1;g.add(hairCap);
 const eyeMat=mat(0x211a16,.45);for(const sx of [-.085,.085]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),eyeMat);eye.position.set(sx,2.015,.195);g.add(eye)}
 const armL=new THREE.Group(),armR=new THREE.Group();armL.position.set(-.34,1.55,0);armR.position.set(.34,1.55,0);g.add(armL,armR);
 limb(armL,[0,0,0],[-.06,-.42,.02],.115,.09,cm);limb(armL,[-.06,-.42,.02],[-.02,-.78,.08],.085,.07,sm);
 limb(armR,[0,0,0],[.06,-.42,.02],.115,.09,cm);limb(armR,[.06,-.42,.02],[.02,-.78,.08],.085,.07,sm);
 const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.17,.43,0);legR.position.set(.17,.43,0);g.add(legL,legR);
 limb(legL,[0,0,0],[0,-.28,0],.12,.095,leather);limb(legL,[0,-.28,0],[0,-.42,.03],.095,.08,dark);
 limb(legR,[0,0,0],[0,-.28,0],.12,.095,leather);limb(legR,[0,-.28,0],[0,-.42,.03],.095,.08,dark);
 const sash=box(g,.24,1.3,.22,.1,.95,.06,trim);sash.rotation.z=-.22;
 const headwrap=new THREE.Mesh(new THREE.SphereGeometry(.265,16,10),mat(isGuide?0xefe0c2:0x80664c));headwrap.position.set(0,2.16,0);headwrap.scale.set(1,.42,1);g.add(headwrap);
 if(isGuide){const scarf=box(g,0,1.75,.19,.46,.12,.09,trim);scarf.rotation.z=.08}
 g.userData={phase:Math.random()*6,originX:x,originZ:z,armL,armR,legL,legR};return g
}
function trimColor(style){return mat(({median:0x806047,bukhara:0x3e716d,alexandria:0x9d7650,granada:0x8b4934,rome:0x80533e})[style]||0x806047)}
function surfaceTexture(base,seed=1,scale=1){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
 let s=seed>>>0;const rand=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<19000;i++){const v=Math.floor(rand()*46)-23;ctx.fillStyle='rgba('+[v>0?255:0,v>0?255:0,v>0?255:0,Math.abs(v)/300].join(',')+')';ctx.fillRect(rand()*512,rand()*512,1+rand()*3,1+rand()*3)}
 ctx.strokeStyle='rgba(55,39,25,.16)';ctx.lineWidth=2;
 for(let y=0;y<512;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke()}
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(scale,scale);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function addLantern(parent,x,y,z,glow){
 const frame=mat(0x493421,.55),glass=new THREE.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:.75,roughness:.25});
 const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.28,.42,.28),glass);g.add(body);
 for(const yy of [-.25,.25]){const rim=new THREE.Mesh(new THREE.BoxGeometry(.38,.055,.38),frame);rim.position.y=yy;g.add(rim)}
 const cap=new THREE.Mesh(new THREE.ConeGeometry(.22,.2,4),frame);cap.position.y=.34;g.add(cap);
 const light=new THREE.PointLight(glow,1.1,8,2);light.position.y=0;g.add(light);lanternLights.push({light,seed:x*2.7+z});return g;
}
function addTree(parent,x,z){
 const trunk=mat(0x62432b),leaf=mat(0x526b3e);
 const t=new THREE.Group();t.position.set(x,0,z);parent.add(t);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,2.4,8),trunk);stem.position.y=1.2;t.add(stem);
 for(let i=0;i<5;i++){const crown=new THREE.Mesh(new THREE.SphereGeometry(.8,12,10),leaf);crown.position.set(Math.sin(i*1.25)*.55,2.35+Math.cos(i*1.7)*.35,Math.cos(i*1.25)*.5);crown.scale.set(1,.8,1);t.add(crown)}
 return t;
}
function buildCity(name){
const d=cities[name];walkVelocity=new THREE.Vector3();jumpVelocity=0;onGround=true;lanternLights=[];cityTime=0;scene=new THREE.Scene();const sky={median:0xb8c9ca,bukhara:0xc9c0a3,alexandria:0xa8cbd3,granada:0xc3b9a4,rome:0xbec9cb}[d.style];scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,35,105);
scene.add(new THREE.HemisphereLight(0xffe8cb,0x4b4538,.92));const fill=new THREE.DirectionalLight(0xffc88b,.38);fill.position.set(20,12,-25);scene.add(fill);const sun=new THREE.DirectionalLight(0xffd6a0,1.7);sun.position.set(-18,30,15);sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<700?512:1024,innerWidth<700?512:1024);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
const ground=mat(({median:0xb9a98b,bukhara:0xc6ad83,alexandria:0xd5c4a0,granada:0xb9a27e,rome:0x9c988b})[d.style]);
ground.map=surfaceTexture('#b8a98e',17,7);ground.color.set(0xffffff);ground.roughness=.96;
box(scene,0,-.35,0,100,.5,100,ground);
// A hand-laid stone street with varied paving, worn edges and a raised central path.
const paving=mat(0xc8b89b);paving.map=surfaceTexture('#bcae94',31,5);paving.color.set(0xffffff);
for(let z=-39;z<40;z+=2.1)for(let x=-3.1;x<=3.1;x+=1.55){const tile=box(scene,x,-.055,z,1.48,.07,1.98,paving);tile.position.x+=((Math.floor(z)+Math.floor(x))%2)*.12;}
const curb=mat(0x806f59);box(scene,-3.75,.08,0,.22,.22,80,curb);box(scene,3.75,.08,0,.22,.22,80,curb);
const stone=mat(({median:0x9e8062,bukhara:0xc17f4b,alexandria:0xd7c49c,granada:0xc18a52,rome:0xb7aa94})[d.style]),light=mat(0xe4cda9),roofM=mat(({median:0x80634c,bukhara:0x4b8c83,alexandria:0x9b8064,granada:0x9d543a,rome:0x8e5140})[d.style]),wood=mat(0x67452f),cloth=mat(0x9a4930),green=mat(0x7c9360);
stone.map=surfaceTexture('#a88a6a',43,2.2);stone.color.set(0xffffff);stone.roughness=.94;
wood.map=surfaceTexture('#684a34',71,1.5);wood.color.set(0xffffff);
box(scene,0,.02,0,7,.08,80,mat(0xb7a58a));
for(let side of [-1,1])for(let i=0;i<8;i++){let z=-34+i*9,x=side*(8+(i%3)*1.5),w=5+(i%2),h=4+(i%3)*1.1;const facade=box(scene,x,h/2,z,w,h,5,i%2?stone:light);facade.castShadow=true;for(let wy=1.35;wy<h-.45;wy+=1.55){for(let wx=-1;wx<=1;wx++){const win=box(scene,x+wx*w*.27,wy,z+2.56,.62,.9,.07,wood);const lintel=box(scene,x+wx*w*.27,wy+.52,z+2.6,.78,.12,.12,light);box(scene,x+wx*w*.27,wy,z+2.66,.07,.88,.05,trimColor(d.style));}}if(d.style==='rome'){roof(scene,x,h,z,w,1.8,5,roofM);for(let c=-1;c<=1;c++)box(scene,x+c*1.25,1.45,z+2.55,.28,2.9,.35,light)}else{roof(scene,x,h+.5,z,w,1.5,5,roofM);for(let c=-1;c<=1;c++)box(scene,x+c*1.45,1.2,z+2.55,.22,2.4,.28,wood)}}
if(d.style==='median'){for(let i=0;i<4;i++){const y=1+i*1.7;box(scene,-23,y,-14,10,1.4,9,stone);box(scene,23,y,-14,10,1.4,9,stone)}}
if(d.style==='bukhara'){for(let x of [-18,18]){const tower=new THREE.Mesh(new THREE.CylinderGeometry(1.3,.9,12,16),stone);tower.position.set(x,6,-18);scene.add(tower);const dome=new THREE.Mesh(new THREE.SphereGeometry(3,18,12,0,Math.PI*2,0,Math.PI/2),roofM);dome.position.set(x,12,-18);scene.add(dome)}}
if(d.style==='alexandria'){for(let i=0;i<6;i++)box(scene,22,2,-28+i*5,1,4,1,light)}
if(d.style==='granada'){for(let z of [-18,-8]){const dome=new THREE.Mesh(new THREE.SphereGeometry(4,18,12,0,Math.PI*2,0,Math.PI/2),roofM);dome.position.set(-19,5,z);scene.add(dome)}for(let x=-3;x<=3;x+=3)arch(scene,x,-22,stone)}
if(d.style==='rome'){const col=new THREE.Mesh(new THREE.CylinderGeometry(8,8,2,32),stone);col.position.set(22,1,-20);scene.add(col);for(let i=0;i<12;i++){let a=i*Math.PI/6;box(scene,22+8*Math.cos(a),3,-20+8*Math.sin(a),.8,4,.8,light)}}
// City-specific landmark pass: each destination receives a distinct, recognizable architectural silhouette.
function addCityLandmark(name){
 const d=cities[name], stone=mat(({median:0xb18c66,bukhara:0xc79a62,alexandria:0xd8c6a3,granada:0xc69b69,rome:0xb8aa91})[d.style]), edge=mat(({median:0x76543b,bukhara:0x397a73,alexandria:0x9c7952,granada:0x8c4932,rome:0x8e5942})[d.style]), shadow=mat(0x49382b);
 const g=new THREE.Group();g.position.set(0,0,-25);scene.add(g);landmarkFallback=g;
 const cylinder=(x,y,z,r1,r2,h,m,segments=24)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o};
 const dome=(x,y,z,r,m)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,24,16,0,Math.PI*2,0,Math.PI/2),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
 const wall=(x,y,z,w,h,dep,m)=>{const o=box(g,x,y,z,w,h,dep,m);o.castShadow=true;o.receiveShadow=true;return o};
 if(name==='همدان'){
  // Interpretive reconstruction: a fortified Median-period mud-brick citadel, not a claim of an excavated intact monument.
  wall(0,2.5,0,17,5,2,stone);wall(0,5.1,0,18,.35,2.3,edge);
  for(let x=-7;x<=7;x+=3.5){wall(x,6.2,0,1.2,2.4,1.5,stone);roof(g,x,7.4,0,1.3,1.2,1.5,edge)}
  wall(0,2.4,1.1,5,4.8,.35,shadow);for(let x=-5;x<=5;x+=2.5){wall(x,1.2,1.3,.18,2.4,.2,edge)}
  for(let x=-8;x<=8;x+=2)wall(x,.35,1.25,.1,.7,.16,edge);
 }else if(name==='بخارا'){
  // Kalyan-style minaret: tapered brick shaft with ornamental horizontal bands.
  const tower=new THREE.Group();tower.position.set(-7,0,0);g.add(tower);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(1.25,2.05,13,32),stone);shaft.position.y=6.5;shaft.castShadow=true;tower.add(shaft);
  for(let y=1.2;y<12.5;y+=1.35){const band=new THREE.Mesh(new THREE.CylinderGeometry(2.05-y*.061,2.05-y*.061,.16,32),edge);band.position.y=y;tower.add(band)}
  cylinder(-7,13.25,0,1.15,1.3,1.1,edge,24);cylinder(-7,14.05,0,1.42,1.42,.28,shadow,24);
  for(let a=0;a<12;a++){const ang=a*Math.PI/6;const slit=wall(-7+1.18*Math.cos(ang),9,1.18*Math.sin(ang),.13,.85,.13,shadow);slit.rotation.y=-ang}
  // Ark-like fortified gate and courtyard walls.
  wall(6,3,0,12,6,1.4,stone);wall(6,6.15,0,12,.3,1.7,edge);wall(6,2.1,.85,3.2,4.2,.25,shadow);
  dome(6,6.1,-1,2.2,edge);
 }else if(name==='اسکندریه'){
  // Pharos lighthouse-inspired stepped harbor tower, a documented historical landmark reconstruction.
  wall(-2,2.5,0,13,5,11,stone);wall(-2,7.1,0,9,4.2,8,light);wall(-2,11,0,5.5,3.6,5.5,stone);
  cylinder(-2,13.2,0,2.4,2.4,.5,edge,8);cylinder(-2,14.3,0,1.2,1.2,2,stone,12);
  const flame=new THREE.PointLight(0xffc36a,2.2,26);flame.position.set(-2,15.5,0);g.add(flame);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),new THREE.MeshStandardMaterial({color:0xffd17b,emissive:0xffa32a,emissiveIntensity:2}));glow.position.copy(flame.position);g.add(glow);
  for(let x=-7;x<=3;x+=2)wall(x,1.5,5.65,.22,3,.3,edge);
 }else if(name==='گرانادا'){
  // Alhambra-inspired Nasrid palace court with horseshoe arches, patterned arcade and reflecting pool.
  wall(0,3.3,0,19,6.6,1.1,stone);wall(0,6.7,0,20,.28,1.3,edge);
  for(let x=-7.5;x<=7.5;x+=3){wall(x,2.2,.65,.35,4.4,.45,edge);const archRing=new THREE.Mesh(new THREE.TorusGeometry(1.45,.18,10,24,Math.PI),edge);archRing.position.set(x+1.45,4.4,.9);archRing.rotation.z=Math.PI;g.add(archRing)}
  wall(0,.16,4,12,.24,5,mat(0x6b9a9a,.2));
  for(let x=-4;x<=4;x+=2)for(let z=2;z<=6;z+=2){const tile=wall(x,.31,z,.85,.05,.85,(x+z)%2?edge:light);tile.rotation.y=Math.PI/4}
  dome(0,7.2,-1,3,edge);
 }else if(name==='رم'){
  // Colosseum-inspired elliptical amphitheatre with repeated arcades and engaged columns.
  const oval=new THREE.Mesh(new THREE.CylinderGeometry(9,10,7,48,1,true),stone);oval.position.set(0,3.5,0);oval.scale.z=.72;oval.castShadow=true;g.add(oval);
  for(let level=0;level<2;level++)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=9.2*Math.cos(a),z=6.7*Math.sin(a);const p=wall(x,1.8+level*3.35,z,1.1,2.5,.35,shadow);p.rotation.y=-a;const lintel=wall(x,3.08+level*3.35,z,1.35,.18,.4,edge);lintel.rotation.y=-a}
  const crown=new THREE.Mesh(new THREE.TorusGeometry(9.4,.3,10,48),edge);crown.position.y=7; crown.scale.z=.72;g.add(crown);
  const arena=new THREE.Mesh(new THREE.CircleGeometry(6.2,48),mat(0xb49a75));arena.rotation.x=-Math.PI/2;arena.position.y=.08;arena.scale.y=.72;g.add(arena);
 }
}
addCityLandmark(name);
async function loadCityLandmark(city){
 const assets={
  'اسکندریه':{url:'https://mint.gg/free-3d-models/download/lighthouse-of-alexandria.glb',scale:8.5,position:[-22,0,-20]},
  'گرانادا':{url:'https://mint.gg/free-3d-models/download/alhambra-palace.glb',scale:9,position:[0,0,-25]},
  'رم':{url:'https://mint.gg/free-3d-models/download/roman-colosseum.glb',scale:10,position:[0,0,-25]}
 };
 const asset=assets[city];if(!asset)return;
 try{
  if(!modelLoader){
   if(!document.querySelector('script[type="importmap"]')){const map=document.createElement('script');map.type='importmap';map.textContent=JSON.stringify({imports:{three:'https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.module.js'}});document.head.appendChild(map)}
   const mod=await import('https://cdn.jsdelivr.net/npm/three@0.150.1/examples/jsm/loaders/GLTFLoader.js');modelLoader=new mod.GLTFLoader();modelLoader.setCrossOrigin('anonymous');
  }
  modelLoader.load(asset.url,gltf=>{if(active!==city||!scene)return;const model=gltf.scene;model.scale.setScalar(asset.scale);model.position.set(...asset.position);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.envMapIntensity=1.05;o.material.needsUpdate=true}}});scene.add(model);if(landmarkFallback){scene.remove(landmarkFallback);landmarkFallback=null}},undefined,error=>console.warn('CC0 landmark model unavailable; keeping local reconstruction:',city,error));
 }catch(error){console.warn('GLB loader unavailable; keeping local reconstruction:',city,error)}
}
loadCityLandmark(name);
// Atmospheric pass: warm volumetric-style ambience, subtle drifting dust and a readable skyline.
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(150,24,16),new THREE.MeshBasicMaterial({color:sky,side:THREE.BackSide,fog:false}));scene.add(skyDome);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(2.8,20,16),new THREE.MeshBasicMaterial({color:0xffd59a}));sunDisc.position.set(-42,42,-76);scene.add(sunDisc);
const dustCount=innerWidth<700?180:420,dustPositions=new Float32Array(dustCount*3),dustSpeeds=new Float32Array(dustCount);
for(let i=0;i<dustCount;i++){dustPositions[i*3]=(Math.random()-.5)*62;dustPositions[i*3+1]=Math.random()*13+.5;dustPositions[i*3+2]=(Math.random()-.5)*75;dustSpeeds[i]=.12+Math.random()*.28}
const dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(dustPositions,3));
dust=new THREE.Points(dustGeometry,new THREE.PointsMaterial({color:0xffdfad,size:.055,transparent:true,opacity:.38,depthWrite:false,sizeAttenuation:true}));scene.add(dust);
const ambientRim=new THREE.DirectionalLight(0xffd8a4,.28);ambientRim.position.set(5,9,24);scene.add(ambientRim);
marketGroup=new THREE.Group();scene.add(marketGroup);for(let i=0;i<6;i++){const x=(i%2?1:-1)*(4.5+(i%3)*1.2),z=5+Math.floor(i/2)*7;box(marketGroup,x,1.2,z,2.5,2.4,2,wood);const canopy=box(marketGroup,x,2.55,z,3.2,.22,2.6,i%2?cloth:green);canopy.castShadow=true;for(let k=0;k<5;k++){const stripe=box(marketGroup,x-1.25+k*.62,2.69,z, .035,.035,2.55,mat(0xe6c99a));stripe.position.y=2.69;}canopy.rotation.z=(i%2?.04:-.04);for(let j=0;j<3;j++){const goods=new THREE.Mesh(new THREE.SphereGeometry(.24,14,10),mat([0xb87943,0x829b65,0xd2a64e][j]));goods.castShadow=true;goods.position.set(x-0.7+j*.65,1.55,z-1.08);marketGroup.add(goods)}}
people=[];for(let i=0;i<20;i++){const lane=((i%4)-1.5)*1.25,z=-30+Math.floor(i/4)*13.5;let p=person(scene,lane,z,[0x8e5337,0x667b56,0xb18a5c,0x6f647e,0x9a6242][i%5]);p.userData={phase:i*.8,originX:lane,originZ:z,walkDir:i%2?1:-1,walkSpeed:.48+(i%5)*.09};people.push(p)}
guide=person(scene,1.8,3,({median:0x8b5134,bukhara:0x527b76,alexandria:0xb48b62,granada:0x76513b,rome:0x9a805d})[d.style],0xb9825e,true);
// Architectural detail pass: masonry bands, carved portals, timber balconies and warm street lighting.
const trim=mat(0x6e5037),darkStone=mat(0x594638),metal=mat(0x382b20,.48);
for(let side of [-1,1]){
 for(let i=0;i<8;i++){
  const z=-34+i*9,x=side*(8+(i%3)*1.5),w=5+(i%2),h=4+(i%3)*1.1;
  // Deep-set window reveals and lintels give façades real depth.
  for(let wy=1.35;wy<h-.45;wy+=1.55)for(let wx=-1;wx<=1;wx++){
   box(scene,x+wx*w*.27,wy,z+2.68,.78,1.05,.12,darkStone);
   box(scene,x+wx*w*.27,wy+.55,z+2.75,.9,.13,.16,light);
   box(scene,x+wx*w*.27-.37,wy,z+2.76,.08,1.02,.12,trim);
   box(scene,x+wx*w*.27+.37,wy,z+2.76,.08,1.02,.12,trim);
  }
  box(scene,x,h-.25,z+2.72,w+.15,.22,.18,trim);
  // Small projecting balcony and carved brackets.
  if(i%2===0){
   box(scene,x,h*.62,z+2.95,2.1,.12,.75,wood);
   for(let q=-2;q<=2;q++)box(scene,x+q*.42,h*.62-.28,z+3.28,.055,.5,.055,metal);
   for(let q=-1;q<=1;q++)box(scene,x+q*.65,h*.62-.12,z+2.9,.14,.24,.14,trim);
  }
 }
}
for(let z=-29;z<31;z+=12){addLantern(scene,-4.1,3.1,z,0xffb65b);addLantern(scene,4.1,3.1,z,0xffc879)}
if(d.style==='bukhara'||d.style==='granada'){addTree(scene,-12,10);addTree(scene,13,17)}
// A monumental city gate anchors the vanishing point and makes the street read as a place.
const gate=new THREE.Group();gate.position.set(0,0,-38);scene.add(gate);
box(gate,0,3.7,0,15,7.4,2.2,stone);
box(gate,0,7.55,.05,16,.38,2.5,trim);
for(let side of [-1,1]){box(gate,side*5.2,4.2,1.2,1.2,8.4,1.1,light);for(let k=0;k<5;k++)box(gate,side*5.2,1.2+k*1.35,1.82,1.35,.09,.08,trim)}
const portal=new THREE.Mesh(new THREE.BoxGeometry(5.2,5.8,.5),darkStone);portal.position.set(0,2.9,1.15);gate.add(portal);
const archTop=new THREE.Mesh(new THREE.TorusGeometry(2.55,.22,10,32,Math.PI),trim);archTop.rotation.z=Math.PI;archTop.position.set(0,5.6,1.45);gate.add(archTop);
for(let k=0;k<7;k++){const rosette=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),mat(k%2?0xb88a50:0x806044));rosette.position.set(-2.2+k*.73,6.65,1.4);gate.add(rosette)}
// Market awnings gain stitched edges, hanging textiles and clustered produce.
for(let i=0;i<6;i++){const x=(i%2?1:-1)*(4.5+(i%3)*1.2),z=5+Math.floor(i/2)*7;for(let k=0;k<7;k++){const val=box(marketGroup,x-1.45+k*.48,2.72,z, .025,.05,2.65,k%2?mat(0xe4c99d):mat(0x744b36));}for(let j=0;j<4;j++){const sack=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8),mat([0xb47a3e,0x71824d,0xc7a45c,0x8e5940][j]));sack.scale.set(1,.75,1);sack.position.set(x-.8+j*.5,1.25,z-1.22);marketGroup.add(sack)}}
camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,180);camera.position.set(0,16,27);yaw=Math.PI;pitch=-.25;
renderer=new THREE.WebGLRenderer({antialias:innerWidth>720,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<=720?1.15:1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=innerWidth>600;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(sky,1);if('SRGBColorSpace' in THREE)renderer.outputColorSpace=THREE.SRGBColorSpace;let stage=$('cityStage');if(!stage){const game=$('cityGame');if(!game)throw new Error('بخش نمایش شهر در صفحه پیدا نشد.');stage=document.createElement('div');stage.id='cityStage';stage.className='city-stage';game.prepend(stage)}stage.querySelectorAll('canvas').forEach(c=>c.remove());stage.prepend(renderer.domElement);
const touchPad=document.createElement('div');touchPad.className='city-touch-pad';touchPad.setAttribute('aria-label','کنترل لمسی حرکت');touchPad.innerHTML='<button data-key="KeyW" aria-label="حرکت جلو">▲</button><div><button data-key="KeyA" aria-label="حرکت چپ">◀</button><button data-key="KeyS" aria-label="حرکت عقب">▼</button><button data-key="KeyD" aria-label="حرکت راست">▶</button></div>';stage.appendChild(touchPad);touchPad.querySelectorAll('button').forEach(btn=>{const code=btn.dataset.key;const down=e=>{e.preventDefault();keys[code]=true;btn.setPointerCapture?.(e.pointerId)};const up=e=>{e.preventDefault();keys[code]=false};btn.addEventListener('pointerdown',down);['pointerup','pointercancel','lostpointercapture'].forEach(type=>btn.addEventListener(type,up));});
if(!document.getElementById('cityTouchStyle')){const style=document.createElement('style');style.id='cityTouchStyle';style.textContent='.city-touch-pad{position:absolute;z-index:4;left:16px;bottom:112px;display:none;gap:5px;direction:ltr;touch-action:none;user-select:none}.city-touch-pad>div{display:flex;gap:5px}.city-touch-pad button{width:48px;height:44px;border:1px solid #f1d5a477;border-radius:12px;background:#211b16c9;color:#fff;font-size:17px;backdrop-filter:blur(8px);touch-action:none}.city-touch-pad button:active{background:#a86d3c}.city-game.open .city-touch-pad{display:flex;flex-direction:column;align-items:center}@media(min-width:900px){.city-touch-pad{display:none!important}}';document.head.appendChild(style)}
clock=new THREE.Clock();started=false;walkVelocity.set(0,0,0);const start=performance.now();function animate(){raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);cityTime+=dt;if(!started){const t=Math.min(1,(performance.now()-start)/2600);camera.position.set(0,16-13*(t*t*(3-2*t)),27-17*t);camera.lookAt(0,1,0);if(t===1){started=true;showGreeting()}}else{let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);const v=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const right=new THREE.Vector3(v.z,0,-v.x);const desired=new THREE.Vector3();if(moveMode){desired.addScaledVector(v,forward);desired.addScaledVector(right,side)}if(desired.lengthSq()>0)desired.normalize().multiplyScalar(6.2);walkVelocity.lerp(desired,1-Math.exp(-dt*(desired.lengthSq()>0?10:7)));const step=walkVelocity.clone().multiplyScalar(dt);const nextX=THREE.MathUtils.clamp(camera.position.x+step.x,-29,29),nextZ=THREE.MathUtils.clamp(camera.position.z+step.z,-36,35);const blocked=(x,z)=>{for(let s of [-1,1])for(let i=0;i<8;i++){const bx=s*(8+(i%3)*1.5),bz=-34+i*9,bw=5+(i%2);if(Math.abs(x-bx)<bw*.5+.48&&Math.abs(z-bz)<3.05)return true}for(let i=0;i<6;i++){const bx=(i%2?1:-1)*(4.5+(i%3)*1.2),bz=5+Math.floor(i/2)*7;if(Math.abs(x-bx)<1.75&&Math.abs(z-bz)<1.55)return true}if(Math.abs(x)<8.2&&Math.abs(z+25)<1.7)return true;if(active==='رم'&&Math.hypot(x,z+25)<9.5)return true;if(active==='گرانادا'&&Math.abs(x)<9.4&&Math.abs(z+25)<9.5)return true;if(active==='اسکندریه'&&Math.hypot(x+22,z+20)<3.4)return true;if(people.some(p=>Math.hypot(x-p.position.x,z-p.position.z)<.72))return true;return false};if(!blocked(nextX,camera.position.z))camera.position.x=nextX;else walkVelocity.x=0;if(!blocked(camera.position.x,nextZ))camera.position.z=nextZ;else walkVelocity.z=0;const moving=walkVelocity.length()>.28;if(!onGround){jumpVelocity-=14*dt;camera.position.y+=jumpVelocity*dt;if(camera.position.y<=1.68){camera.position.y=1.68;jumpVelocity=0;onGround=true}}else camera.position.y=1.68+(moving?Math.sin(cityTime*7)*Math.min(.025,walkVelocity.length()*.004):0);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;people.forEach(p=>{const u=p.userData;u.phase+=dt*(1.1+u.walkSpeed);p.position.z+=u.walkDir*u.walkSpeed*dt;if(p.position.z>31){p.position.z=31;u.walkDir=-1}else if(p.position.z< -31){p.position.z=-31;u.walkDir=1}p.position.x=u.originX+Math.sin(u.phase*.7)*.12;const gait=Math.sin(u.phase*3.2)*.48;u.legL.rotation.x=gait;u.legR.rotation.x=-gait;u.armL.rotation.x=-gait*.55;u.armR.rotation.x=gait*.55;p.rotation.y=u.walkDir>0?0:Math.PI});if(guide){guide.position.y=.018+Math.sin(cityTime*1.7)*.018;guide.rotation.y=Math.sin(cityTime*.35)*.12}if(dust){const a=dust.geometry.attributes.position;for(let i=0;i<dustCount;i++){let y=a.array[i*3+1]+dustSpeeds[i]*dt;if(y>14)y=.4;a.array[i*3+1]=y;a.array[i*3]+=Math.sin(cityTime*.22+i)*dt*.035}a.needsUpdate=true}lanternLights.forEach((item,i)=>{item.light.intensity=1.05+Math.sin(cityTime*2.1+item.seed+i)*.13});}renderer.render(scene,camera)}animate();
resizeFn=()=>{if(!camera||!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)};addEventListener('resize',resizeFn);
renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointerup',()=>drag=false);renderer.domElement.addEventListener('pointermove',e=>{if(!drag||!started)return;yaw-=(e.clientX-lastX)*.004;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.003,-1.1,.8);lastX=e.clientX;lastY=e.clientY});
}
function ensureThree(){if(window.THREE&&window.THREE.WebGLRenderer)return Promise.resolve();return new Promise(async(resolve,reject)=>{const urls=['https://cdn.jsdelivr.net/npm/three@0.150.1/build/three.module.js','https://unpkg.com/three@0.150.1/build/three.module.js'];let lastError=null;for(const url of urls){try{const mod=await import(url);if(mod&&mod.WebGLRenderer){window.THREE=mod;resolve();return}}catch(e){lastError=e;console.warn('Three.js module source failed:',url,e)}}reject(new Error('موتور سه‌بعدی بارگیری نشد؛ اتصال به CDNهای Three.js را بررسی کنید. '+(lastError&&lastError.message?lastError.message:'')))})}
function showGreeting(){const d=cities[active];$('cityGreeting').textContent=d.greeting;$('cityTranslation').textContent=d.translation;$('cityGuide').textContent=d.guide;$('cityDialog').classList.add('show')}
function interaction(type){const d=cities[active];$('cityDialog').classList.add('show');if(type==='market'){$('cityGreeting').textContent='بازار تاریخی '+active;$('cityTranslation').textContent=d.market;$('cityGuide').textContent='در این بخش، غرفه‌ها و رفت‌وآمد مردم را در بازسازی تعاملی ببینید.'}else showGreeting()}
function stop(){if(raf)cancelAnimationFrame(raf);raf=null;if(renderer){renderer.dispose();renderer.domElement.remove()}document.querySelectorAll('.city-touch-pad').forEach(el=>el.remove());lanternLights=[];dust=null;if(walkVelocity)walkVelocity.set(0,0,0);walkVelocity=null;keys={};if(resizeFn)removeEventListener('resize',resizeFn);scene=null;camera=null;renderer=null;people=[]}
async function open(name){if(!cities[name])name='همدان';active=name;window.selectedHistoryCity=name;$('cityGameTitle').textContent=name;$('cityGameEra').textContent=cities[name].era+' · بازسازی تفسیری';$('cityDialog').classList.remove('show');$('cityGame').classList.add('open');$('cityLoading').classList.remove('hide');$('cityLoading').textContent='در حال اتصال به موتور سه‌بعدی…';stop();try{await ensureThree();buildCity(name);$('cityLoading').classList.add('hide')}catch(e){const detail=e&&e.message?e.message:String(e);$('cityLoading').textContent='خطای بارگذاری: '+detail;console.error('Historical city render error:',e)}}
window.openHistoricalCity=open;
$('closeCityGame').addEventListener('click',()=>{$('cityGame').classList.remove('open');stop()});
$('cityContinue').addEventListener('click',()=>$('cityDialog').classList.remove('show'));
$('cityMarket').addEventListener('click',()=>interaction('market'));
$('cityGuideBtn').addEventListener('click',()=>interaction('guide'));
$('cityMoveBtn').addEventListener('click',()=>{moveMode=!moveMode;$('cityMoveBtn').classList.toggle('active',moveMode);$('cityHint').textContent=moveMode?'WASD یا کلیدهای جهت‌نما: حرکت | ماوس: نگاه به اطراف | Space: پرش | E: تعامل نزدیک راهنما و بازار | موبایل: دکمه‌های جهت‌دار':'حرکت متوقف شد. برای ادامه، دکمهٔ حرکت آزاد را بزنید.'});
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyE'&&active){const gd=guide?Math.hypot(camera.position.x-guide.position.x,camera.position.z-guide.position.z):Infinity;const md=Math.hypot(camera.position.x,camera.position.z-12);if(gd<4.5)interaction('guide');else if(md<7)interaction('market');else{$('cityHint').textContent='برای گفتگو با راهنما نزدیک او شوید؛ برای دیدن غرفه‌ها به بازار نزدیک شوید و E بزنید.'}}if(e.code==='Space'&&!e.repeat&&onGround){jumpVelocity=5.2;onGround=false}keys[e.code]=true},{passive:false});
addEventListener('keyup',e=>keys[e.code]=false);
})();


