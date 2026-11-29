'use strict';
/* تربو مصر - Turbo Masr : prototype */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const Q=new URLSearchParams(location.search);

/* ---------- data ---------- */
const CARS=[
 {id:'fiat',name:'فيات 128',price:0,hp:55,top:150,kg:850,len:3.8,w:1.6,h:1.3,color:0xd9a441},
 {id:'lada',name:'لادا 2107',price:12000,hp:72,top:160,kg:1000,len:4.1,w:1.65,h:1.35,color:0xb23a3a},
 {id:'verna',name:'فيرنا',price:30000,hp:105,top:185,kg:1100,len:4.3,w:1.72,h:1.38,color:0x2f6fd0},
 {id:'bus',name:'ميكروباص',price:22000,hp:85,top:150,kg:1900,len:4.9,w:1.9,h:2.15,color:0xeeeeee,bus:true}
];
const MODS={
 engine:{n:'الموتور',lv:['أصلي','تظبيط راس','16 فالف سبورت','V8 سواب'],cost:[0,4000,12000,40000]},
 turbo:{n:'التيربو',lv:['بدون','تيربو صغير','تيربو كبير','توين تيربو'],cost:[0,6000,16000,35000]},
 exhaust:{n:'الشكمان',lv:['أصلي','سبورت','داون بايب','مفتوح بدون كاتم'],cost:[0,2000,5000,9000]},
 intake:{n:'الهواء',lv:['فلتر عادي','فلتر مخروطي','انتيك مفتوح'],cost:[0,1500,5000]},
 ecu:{n:'الكمبيوتر',lv:['أصلي','تشيب','ريماب + طلقات'],cost:[0,3000,9000]},
 tires:{n:'الكاوتش',lv:['عادي','سبورت','سيميلس'],cost:[0,2500,7000]},
 nitro:{n:'النيتروز',lv:['بدون','نيتروز صغير','نيتروز كبير'],cost:[0,5000,14000]},
 body:{n:'الهيكل',lv:['أصلي','سبويلر','واطي + سبويلر'],cost:[0,2000,6000]}
};
const COLORS=[0xd9a441,0xb23a3a,0x2f6fd0,0xeeeeee,0x111111,0x16a34a,0xf97316,0x9333ea,0xec4899,0x06b6d4];
const hex=c=>'#'+c.toString(16).padStart(6,'0');

/* ---------- save ---------- */
let save;
try{save=JSON.parse(localStorage.getItem('turbomasr1'))}catch(e){}
if(!save)save={coins:6000,cur:'fiat',own:{fiat:{mods:{},color:CARS[0].color}},best:0};
if(Q.get('rich'))save.coins=999999;
function store(){try{localStorage.setItem('turbomasr1',JSON.stringify(save))}catch(e){}}
const carDef=id=>CARS.find(c=>c.id===id);
const lvl=(m,k)=>(m&&m[k])||0;
function build(id){return save.own[id]}

function stats(def,m){
 const e=lvl(m,'engine'),t=lvl(m,'turbo'),x=lvl(m,'exhaust'),i=lvl(m,'intake'),c=lvl(m,'ecu'),ti=lvl(m,'tires'),b=lvl(m,'body');
 const hp=def.hp*(1+.2*e)*(1+.07*i)*(1+.06*x)*(1+.1*c)*(1+.28*t);
 const top=Math.min(330,def.top*Math.pow(hp/def.hp,.35)*(b>0?1.02:1));
 const pw=hp/def.kg*1000;
 return{hp,top,topMs:top/3.6,acc:3+pw*.045,grip:1+.25*ti+.08*b,
   maxRpm:6000+c*600+e*300+(e==3?-400:0),cyl:e==3?8:4,e,t,x,i,c,ti,n:lvl(m,'nitro'),b};
}

/* ---------- three setup ---------- */
const canvas=$('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x0b1030);
scene.fog=new THREE.FogExp2(0x0b1030,.012);
const cam=new THREE.PerspectiveCamera(60,1,.1,400);
scene.add(new THREE.HemisphereLight(0xa0b4ff,0x553322,1.5));
const sun=new THREE.DirectionalLight(0xffd9a8,1.6);sun.position.set(-6,10,6);scene.add(sun);
const rim=new THREE.DirectionalLight(0x88aaff,1.0);rim.position.set(6,4,-8);scene.add(rim);

function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,230,160,1)');r.addColorStop(.3,'rgba(255,170,60,.5)');r.addColorStop(1,'rgba(255,120,0,0)');
 g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const GLOW=glowTex();
function winTex(){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
 g.fillStyle='#15183a';g.fillRect(0,0,64,128);
 for(let y=4;y<128;y+=10)for(let x=4;x<64;x+=10){if(Math.random()<.45){g.fillStyle=Math.random()<.8?'#ffd27a':'#9ad1ff';g.fillRect(x,y,5,6)}}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const WIN=winTex();

/* ---------- car mesh ---------- */
const M=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.45,metalness:.5},o));

function chaikin(p){const o=[],n=p.length;for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}return o}
// side profiles (x along length, rear -> front), y up from ground
const PROF={
 fiat:{lamp:.62,deck:.98,hood:.9,
  body:[[-1.9,.32],[-1.9,.5],[-1.92,.78],[-1.7,.94],[-1.15,.97],[-.85,1.3],[-.35,1.34],[.3,1.34],[.72,.99],[1.4,.92],[1.88,.76],[1.92,.5],[1.9,.32],[1.2,.3],[-1.2,.3]],
  glass:[[-1.02,1.0],[-.8,1.25],[-.3,1.29],[.3,1.29],[.66,1.01]]},
 lada:{lamp:.66,deck:1.02,hood:.95,
  body:[[-2.05,.32],[-2.05,.55],[-2.07,.86],[-1.9,.99],[-1.3,1.01],[-.95,1.38],[-.5,1.43],[.4,1.43],[.8,1.01],[1.5,.98],[2.0,.86],[2.06,.55],[2.05,.32],[1.3,.3],[-1.3,.3]],
  glass:[[-1.12,1.03],[-.9,1.33],[-.5,1.37],[.4,1.37],[.73,1.04]]},
 verna:{lamp:.68,deck:1.02,hood:.95,
  body:[[-2.15,.32],[-2.17,.6],[-2.12,.86],[-1.9,1.0],[-1.35,1.02],[-.7,1.36],[-.2,1.47],[.4,1.46],[.95,1.04],[1.5,.95],[2.05,.8],[2.17,.58],[2.15,.32],[1.4,.29],[-1.4,.29]],
  glass:[[-1.25,1.04],[-.72,1.32],[-.2,1.41],[.35,1.4],[.88,1.06]]},
 bus:{lamp:.9,deck:2.15,hood:1.2,
  body:[[-2.45,.32],[-2.45,1.95],[-2.3,2.1],[.9,2.1],[1.55,1.55],[2.25,1.05],[2.45,.75],[2.45,.32],[1.5,.3],[-1.5,.3]],
  glass:[[-2.2,1.3],[-2.2,1.93],[.85,2.0],[1.5,1.52],[1.5,1.3]]}
};
function buildCar(def,mods,color,opts={}){
 const g=new THREE.Group();const s=stats(def,mods||{});
 const low=s.b>=2?-.1:0;
 const paint=M(color,{roughness:.28,metalness:.7});
 const dark=M(0x0a0a10,{roughness:.8,metalness:.2});
 const glass=M(0x1b2a44,{roughness:.1,metalness:.9});
 const L=def.len,W=def.w,H=def.h;
 const base=low; // lowered body offset
 const P=PROF[def.id]||PROF.lada;
 const mk=(pts,w,mat,grow)=>{
   let q=pts.map(p=>[p[0],p[1]+base]);
   for(let k=0;k<2;k++)q=chaikin(q);
   const sh=new THREE.Shape(q.map(p=>new THREE.Vector2(p[0],p[1])));
   const bv=.09;
   const gm=new THREE.ExtrudeGeometry(sh,{depth:w-bv*2,bevelEnabled:true,bevelThickness:bv,bevelSize:bv*(grow?.2:1),bevelSegments:3,curveSegments:1});
   gm.translate(0,0,-(w-bv*2)/2);gm.rotateY(Math.PI/2);
   gm.computeVertexNormals();
   return new THREE.Mesh(gm,mat);
 };
 // profile x runs rear(-) to front(+); rotateY(90deg) maps +x to -z, so the front faces -z
 g.add(mk(P.body,W-.12,paint));
 g.add(mk(P.glass,W-.08,glass,true));
 if(def.bus){const rw=new THREE.Mesh(new THREE.BoxGeometry(W*.8,.55,.05),glass);rw.position.set(0,base+1.55,L/2+.01);g.add(rw)}
 const bump=(z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(W*.98,.16,.12),dark);b.position.set(0,base+.42,z);g.add(b)};
 bump(-L/2-.06);bump(L/2+.06);
 const lampY=P.lamp;
 const hl=M(0xfff2c0,{emissive:0xffe9a0,emissiveIntensity:1.2});
 const tl=M(0xff2222,{emissive:0xff1111,emissiveIntensity:1.4});
 for(const sx of[-1,1]){
  const a=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,.06),hl);a.position.set(sx*W*.34,base+lampY,-L/2-.12);g.add(a);
  const b=new THREE.Mesh(new THREE.BoxGeometry(.3,.14,.06),tl);b.position.set(sx*W*.34,base+lampY,L/2+.12);g.add(b);
 }
 const wr=.33,wheels=[];
 const tireM=M(0x0c0c0c,{roughness:.9,metalness:0});const rimM=M(0xcfd3dc,{metalness:.9,roughness:.25});
 for(const sx of[-1,1])for(const sz of[-1,1]){
  const w=new THREE.Group();
  const t=new THREE.Mesh(new THREE.CylinderGeometry(wr,wr,.26,16),tireM);t.rotation.z=Math.PI/2;w.add(t);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(wr*.62,wr*.62,.28,8),rimM);r.rotation.z=Math.PI/2;w.add(r);
  w.position.set(sx*(W/2-.05),wr+low*.3,sz*(L/2-.75));g.add(w);wheels.push(w);
 }
 // exhaust tip
 const pr=.05+.025*s.x;
 const pipe=new THREE.Mesh(new THREE.CylinderGeometry(pr,pr,.3,10),M(0xaaaaaa,{metalness:1,roughness:.2}));
 pipe.rotation.x=Math.PI/2;pipe.position.set(W*.28,base+.38,L/2+.2);g.add(pipe);
 if(s.x>=2){const p2=pipe.clone();p2.position.x=-W*.28;g.add(p2)}
 // flame sprite
 const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:0xff7a1a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
 fl.scale.set(0,0,0);fl.position.set(W*.28,base+.38,L/2+.5);g.add(fl);
 // spoiler
 if(s.b>=1){
  const sp=new THREE.Mesh(new THREE.BoxGeometry(W*.95,.06,.35),dark);sp.position.set(0,base+P.deck,L/2-.2);g.add(sp);
  for(const sx of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.06,.3,.1),dark);p.position.set(sx*W*.38,sp.position.y-.15,L/2-.2);g.add(p)}
 }
 // turbo hood scoop
 if(s.t>=1&&!def.bus){const sc=new THREE.Mesh(new THREE.BoxGeometry(.55,.1+.05*s.t,.6),dark);sc.position.set(0,base+P.hood,-L*.26);g.add(sc)}
 // nitro bottle
 if(s.n>=1&&!def.bus){const nb=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.5,10),M(0x3b82f6,{metalness:.9}));nb.rotation.x=Math.PI/2;nb.position.set(0,base+.75,L*.3);nb.scale.set(1,1,1);g.add(nb)}
 // underglow
 const ug=new THREE.Mesh(new THREE.PlaneGeometry(W*1.4,L*1.2),new THREE.MeshBasicMaterial({map:GLOW,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,color:s.n>0?0xc026d3:0xff8a00}));
 ug.rotation.x=-Math.PI/2;ug.position.y=.03;g.add(ug);
 g.userData={wheels,flame:fl,len:L,w:W,s};
 return g;
}

/* ---------- audio ---------- */
class Sound{
 constructor(){this.ok=false}
 init(){
  if(this.ok)return;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  const c=this.c=new AC();
  this.master=c.createGain();this.master.gain.value=.55;
  const comp=c.createDynamicsCompressor();this.master.connect(comp);comp.connect(c.destination);
  // noise buffer
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=nb;
  // engine
  this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=1.2;
  this.sh=c.createWaveShaper();this.sh.oversample='2x';
  this.eg=c.createGain();this.eg.gain.value=0;
  this.o=[['sawtooth',1,.55],['square',2,.18],['sawtooth',.5,.5],['sawtooth',1.51,.12]].map(([t,m,g])=>{
    const o=c.createOscillator();o.type=t;const gn=c.createGain();gn.gain.value=g;o.connect(gn);gn.connect(this.lp);o.start();return{o,m}});
  this.lp.connect(this.sh);this.sh.connect(this.eg);this.eg.connect(this.master);
  // lumpy idle LFO
  this.lfo=c.createOscillator();this.lfoG=c.createGain();this.lfoG.gain.value=.15;this.lfo.frequency.value=8;this.lfo.connect(this.lfoG);this.lfoG.connect(this.eg.gain);this.lfo.start();
  // exhaust rasp noise
  this.n1=this.noise();this.nbp=c.createBiquadFilter();this.nbp.type='bandpass';this.nbp.frequency.value=600;this.nbp.Q.value=.8;this.ng=c.createGain();this.ng.gain.value=0;
  this.n1.connect(this.nbp);this.nbp.connect(this.ng);this.ng.connect(this.master);
  // intake hiss
  this.n2=this.noise();this.ihp=c.createBiquadFilter();this.ihp.type='highpass';this.ihp.frequency.value=2500;this.ig=c.createGain();this.ig.gain.value=0;
  this.n2.connect(this.ihp);this.ihp.connect(this.ig);this.ig.connect(this.master);
  // turbo whistle
  this.w1=c.createOscillator();this.w1.type='sine';this.w2=c.createOscillator();this.w2.type='triangle';
  this.wg=c.createGain();this.wg.gain.value=0;this.w1.connect(this.wg);this.w2.connect(this.wg);this.wg.connect(this.master);this.w1.start();this.w2.start();
  // nitro whoosh
  this.n3=this.noise();this.nf=c.createBiquadFilter();this.nf.type='bandpass';this.nf.frequency.value=1200;this.nf.Q.value=.5;this.nog=c.createGain();this.nog.gain.value=0;
  this.n3.connect(this.nf);this.nf.connect(this.nog);this.nog.connect(this.master);
  this.ok=true;this.last=0;
 }
 noise(){const s=this.c.createBufferSource();s.buffer=this.nb;s.loop=true;s.start();return s}
 curve(a){const n=512,cv=new Float32Array(n),k=a*60+1;for(let i=0;i<n;i++){const x=i*2/n-1;cv[i]=(1+k)*x/(1+k*Math.abs(x))}return cv}
 setBuild(s){this.s=s;if(!this.ok)return;this.sh.curve=this.curve(.15+.2*s.x+.1*s.c+.1*(s.e==3));this.sh.oversample='2x'}
 resume(){if(this.ok&&this.c.state!=='running')this.c.resume()}
 update(rpm,thr,boost,nitro,dt){
  if(!this.ok||!this.s)return;const s=this.s,t=this.c.currentTime,f=rpm/60*s.cyl/2;
  const rf=clamp((rpm-900)/(s.maxRpm-900),0,1);
  this.o.forEach(x=>x.o.frequency.setTargetAtTime(f*x.m,t,.03));
  const brightness=500+rf*(1500+s.x*900)+thr*700+(s.e==3?-250:0);
  this.lp.frequency.setTargetAtTime(brightness,t,.05);
  this.eg.gain.setTargetAtTime((.22+.22*thr+.1*rf)*(1+.18*s.x),t,.05);
  this.lfo.frequency.setTargetAtTime(f/(s.cyl==8?2:1)/2,t,.05);this.lfoG.gain.setTargetAtTime(.1*(1-rf)+.02,t,.1);
  // rasp from exhaust & open pipe
  this.nbp.frequency.setTargetAtTime(400+rf*1800,t,.05);
  this.ng.gain.setTargetAtTime((.02+.06*thr*rf)*(1+s.x*.9),t,.05);
  // intake induction hiss
  this.ig.gain.setTargetAtTime(s.i*.025*thr*(.3+rf),t,.05);
  // turbo whistle: pitch & volume with boost
  const tf=s.t>0?(1500+boost*(2600+s.t*1500)):0;
  this.w1.frequency.setTargetAtTime(Math.max(50,tf),t,.04);this.w2.frequency.setTargetAtTime(Math.max(50,tf*1.5+(s.t>2?400:0)),t,.04);
  this.wg.gain.setTargetAtTime(s.t>0?boost*boost*(.035+.03*s.t):0,t,.05);
  // nitro
  this.nog.gain.setTargetAtTime(nitro?.22:0,t,.06);this.nf.frequency.setTargetAtTime(nitro?1500+rf*1500:600,t,.1);
  // lift-off events
  if(this.pthr!==undefined&&this.pthr>.6&&thr<.2){
    if(s.t>0&&this.pboost>.35)this.bov(this.pboost);
    if((s.c>=1||s.x>=3)&&rf>.35)this.crackle(s.c+(s.x>=3?1:0),rpm);
  }
  this.pthr=thr;this.pboost=boost;
  this.flameOut=this.flame||0;
 }
 burst(type,freq,q,dur,vol){
  const c=this.c,t=c.currentTime,s=c.createBufferSource();s.buffer=this.nb;
  const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=c.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(this.master);s.start(t,Math.random(),dur+.05);
 }
 bov(b){this.burst('highpass',2500,.7,.4+.3*b,.35*b*(.7+this.s.t*.3))}
 crackle(n,rpm){
  const cnt=2+n*2;this.flame=1;
  for(let i=0;i<cnt;i++)setTimeout(()=>{if(!this.ok)return;this.burst('bandpass',250+Math.random()*500,1.2,.09,.9);this.burst('highpass',1500,.5,.05,.3);this.popped=true},i*(70+Math.random()*80));
 }
}
const snd=new Sound();

/* ---------- powertrain model ---------- */
const PT={rpm:900,boost:0,thr:0,gear:0};
function boostStep(s,rpm,thr,dt){
 const rf=clamp((rpm-1500)/(s.maxRpm-1500),0,1);
 const target=s.t>0?thr*clamp(rf*1.4,0,1):0;
 const up=2.2/(0.5+0.35*s.t);
 PT.boost+= (target-PT.boost)*Math.min(1,dt*(target>PT.boost?up:5));
}

/* ---------- world ---------- */
const world=new THREE.Group();scene.add(world);
const roadMat=new THREE.MeshStandardMaterial({color:0x2a2a33,roughness:.9,metalness:.1});
const road=new THREE.Mesh(new THREE.PlaneGeometry(11.6,420),roadMat);road.rotation.x=-Math.PI/2;road.position.z=-190;world.add(road);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(300,420),new THREE.MeshStandardMaterial({color:0x14122a,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.02,-190);world.add(ground);
for(const sx of[-1,1]){const e=new THREE.Mesh(new THREE.BoxGeometry(.15,.05,420),new THREE.MeshBasicMaterial({color:0xffb020}));e.position.set(sx*5.7,.03,-190);world.add(e);
 const barr=new THREE.Mesh(new THREE.BoxGeometry(.4,.7,420),new THREE.MeshStandardMaterial({color:0x777788,roughness:.8}));barr.position.set(sx*6.5,.35,-190);world.add(barr);}
const dashes=[],lamps=[],blds=[];
const dashGeo=new THREE.BoxGeometry(.18,.02,3.5),dashMat=new THREE.MeshBasicMaterial({color:0xe5e5e5});
for(let l=-1;l<=1;l+=2)for(let i=0;i<42;i++){const d=new THREE.Mesh(dashGeo,dashMat);d.position.set(l*1.9,.03,-i*10+10);world.add(d);dashes.push(d)}
for(let i=0;i<14;i++)for(const sx of[-1,1]){
 const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,7,6),new THREE.MeshStandardMaterial({color:0x555566}));pole.position.y=3.5;g.add(pole);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(1.6,.1,.1),pole.material);arm.position.set(-sx*.8,7,0);g.add(arm);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));sp.scale.set(7,7,1);sp.position.set(-sx*1.5,6.8,0);g.add(sp);
 g.position.set(sx*7.4,0,-i*30+20);world.add(g);lamps.push(g)}
for(let i=0;i<22;i++)for(const sx of[-1,1]){
 const h=14+Math.random()*50,w=8+Math.random()*8,t=WIN.clone();t.needsUpdate=true;t.repeat.set(w/10,h/12);
 const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,10+Math.random()*6),new THREE.MeshStandardMaterial({color:0x2b2f57,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.8,roughness:.9}));
 b.position.set(sx*(16+w/2+Math.random()*8),h/2,-i*20+10);world.add(b);blds.push(b)}
// moon
const moon=new THREE.Mesh(new THREE.CircleGeometry(14,32),new THREE.MeshBasicMaterial({color:0xfff1c9,fog:false}));moon.position.set(-60,70,-300);scene.add(moon);
const stars=(()=>{const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<300;i++)p.push((Math.random()-.5)*500,Math.random()*140+20,-320);g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));return new THREE.Points(g,new THREE.PointsMaterial({size:1.6,color:0xffffff,fog:false}))})();scene.add(stars);

// showroom
const show=new THREE.Group();scene.add(show);
const plat=new THREE.Mesh(new THREE.CylinderGeometry(4,4.2,.2,48),new THREE.MeshStandardMaterial({color:0x1b1d3a,metalness:.8,roughness:.25}));plat.position.y=-.1;show.add(plat);
const ring=new THREE.Mesh(new THREE.TorusGeometry(4.05,.05,8,64),new THREE.MeshBasicMaterial({color:0xffa91f}));ring.rotation.x=Math.PI/2;show.add(ring);
const spot=new THREE.SpotLight(0xffe2b0,1.6,30,.6,.5);spot.position.set(0,9,3);spot.target.position.set(0,0,0);show.add(spot);show.add(spot.target);

/* ---------- state ---------- */
let mode='menu',car=null,carDef_=null,S=null,tab='cars',revHeld=false;
const input={l:0,r:0,gas:0,brake:0,nitro:0};
let run=null;
const traffic=[];
const trafficCars=[];

function showCar(){
 if(car){scene.remove(car)}
 const def=carDef(save.cur),b=build(save.cur);
 carDef_=def;car=buildCar(def,b.mods,b.color);S=car.userData.s;
 scene.add(car);snd.setBuild(S);$('carname').textContent=def.name;
}
function setMode(m){
 mode=m;
 const g=m==='garage',d=m==='drive',menu=m==='menu';
 show.visible=g||menu;world.visible=d;moon.visible=stars.visible=d;
 sunVis(d);
 $('menu').classList.toggle('hidden',!menu);$('garage').classList.toggle('hidden',!g);
 $('hud').classList.toggle('hidden',!d);$('ctrl').classList.toggle('hidden',!d);$('exit').classList.toggle('hidden',!(d||g));
 scene.background.set(d?0x0b1030:0x120c24);scene.fog.color.copy(scene.background);scene.fog.density=d?.012:.0;
 if(g)renderGarage();
 if(d)startRun();
 resize();
}
function sunVis(d){sun.intensity=d?1.2:1.6}

/* ---------- garage UI ---------- */
function bars(){
 const s=stats(carDef_,build(save.cur).mods);
 const r=[['القوة',s.hp/450],['السرعة',s.top/330],['التسارع',s.acc/20],['التماسك',s.grip/1.8]];
 $('stats').innerHTML=r.map(([n,v])=>`<div class="stat"><span>${n}</span><i><u style="width:${clamp(v,.04,1)*100}%"></u></i></div>`).join('')+`<div class="stat"><span>حصان</span><b>${Math.round(s.hp)} HP · ${Math.round(s.top)} كم/س</b></div>`;
}
function renderGarage(){
 $('coins').textContent=save.coins;bars();
 [...document.querySelectorAll('#tabs button')].forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
 const P=$('panel');let h='';
 if(tab==='cars'){
  CARS.forEach(c=>{const own=!!save.own[c.id];const cur=save.cur===c.id;
   h+=`<div class="row"><div class="nm"><b>${c.name}</b><small>${c.hp} حصان · ${c.top} كم/س</small></div>`+
   (cur?`<button class="btn dis">مختارة</button>`:own?`<button class="btn sec" data-sel="${c.id}">اختار</button>`:`<button class="btn ${save.coins<c.price?'dis':''}" data-buy="${c.id}">🪙 ${c.price}</button>`)+`</div>`});
 }else if(tab==='mods'){
  const m=build(save.cur).mods;
  Object.keys(MODS).forEach(k=>{const d=MODS[k],l=lvl(m,k),nx=l+1<d.lv.length;
   h+=`<div class="row"><div class="nm"><b>${d.n} <span class="pips">${'●'.repeat(l)}${'○'.repeat(d.lv.length-1-l)}</span></b><small>${d.lv[l]}</small></div>`+
   (nx?`<button class="btn ${save.coins<d.cost[l+1]?'dis':''}" data-mod="${k}">${d.lv[l+1]}<br>🪙 ${d.cost[l+1]}</button>`:`<button class="btn dis">أقصى مستوى</button>`)+`</div>`});
 }else{
  h='<div class="sw">'+COLORS.map(c=>`<div data-col="${c}" class="${build(save.cur).color===c?'on':''}" style="background:${hex(c)}"></div>`).join('')+'</div>';
 }
 P.innerHTML=h;
}
$('panel').addEventListener('click',e=>{
 const t=e.target.closest('[data-sel],[data-buy],[data-mod],[data-col]');if(!t)return;snd.init();snd.resume();
 if(t.dataset.sel){save.cur=t.dataset.sel;showCar();}
 else if(t.dataset.buy){const c=carDef(t.dataset.buy);if(save.coins>=c.price){save.coins-=c.price;save.own[c.id]={mods:{},color:c.color};save.cur=c.id;showCar();}else flash('الفلوس مش كفاية')}
 else if(t.dataset.mod){const k=t.dataset.mod,b=build(save.cur),l=lvl(b.mods,k),cost=MODS[k].cost[l+1];
   if(save.coins>=cost){save.coins-=cost;b.mods[k]=l+1;showCar();revSound();}else flash('الفلوس مش كفاية')}
 else if(t.dataset.col){build(save.cur).color=+t.dataset.col;showCar()}
 store();renderGarage();
});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;renderGarage()});
function flash(msg){const t=$('toast');t.textContent=msg;t.style.opacity=1;clearTimeout(flash.t);flash.t=setTimeout(()=>t.style.opacity=0,900)}
function revSound(){revAuto=1.2}
let revAuto=0;
const rv=$('rev');
const rvOn=e=>{e.preventDefault();snd.init();snd.resume();snd.setBuild(S);revHeld=true};const rvOff=e=>{e.preventDefault();revHeld=false};
['touchstart','mousedown'].forEach(n=>rv.addEventListener(n,rvOn,{passive:false}));['touchend','touchcancel','mouseup','mouseleave'].forEach(n=>rv.addEventListener(n,rvOff,{passive:false}));
$('gDrive').onclick=()=>{snd.init();snd.resume();setMode('drive')};
$('mDrive').onclick=()=>{snd.init();snd.resume();setMode('drive')};
$('mGarage').onclick=()=>{snd.init();snd.resume();setMode('garage')};
let devTap=0,devT=0;$('coins').parentElement.addEventListener('click',()=>{devTap++;clearTimeout(devT);devT=setTimeout(()=>devTap=0,1500);if(devTap>=5){devTap=0;save.coins+=100000;store();$('coins').textContent=save.coins;if(mode==='garage')renderGarage();flash('وضع المطور: +100000')}});
$('exit').onclick=()=>{if(mode==='drive')endRun();else setMode('menu')};

/* ---------- controls ---------- */
function bind(id,key){const el=$(id);
 const on=e=>{e.preventDefault();input[key]=1;el.classList.add('on');snd.init();snd.resume()},off=e=>{e.preventDefault();input[key]=0;el.classList.remove('on')};
 ['touchstart','mousedown'].forEach(n=>el.addEventListener(n,on,{passive:false}));['touchend','touchcancel','mouseup','mouseleave'].forEach(n=>el.addEventListener(n,off,{passive:false}))}
bind('bL','l');bind('bR','r');bind('bG','gas');bind('bB','brake');bind('bN','nitro');
const KM={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake',' ':'nitro',n:'nitro',Shift:'nitro'};
addEventListener('keydown',e=>{const k=KM[e.key];if(k){input[k]=1;e.preventDefault();snd.init();snd.resume()}if(e.key==='r'||e.key==='R'){revHeld=true}});
addEventListener('keyup',e=>{const k=KM[e.key];if(k)input[k]=0;if(e.key==='r'||e.key==='R')revHeld=false});
document.addEventListener('gesturestart',e=>e.preventDefault());

/* ---------- driving ---------- */
const TRK=[{len:4.2,w:1.7,h:1.35,col:[0x888899,0x884444,0x448855,0xccaa44,0x555577]},{len:4.9,w:1.9,h:2.1,col:[0xeeeeee,0xe8e8f0],bus:true,spd:[15,21]},{len:9,w:2.4,h:3,col:[0x3a6a3a,0x6a3a3a],truck:true,spd:[9,13]}];
function mkTraffic(){
 const k=Math.random(),T=k<.6?TRK[0]:k<.88?TRK[1]:TRK[2];
 const col=T.col[Math.floor(Math.random()*T.col.length)];
 let g;
 if(T.truck){g=new THREE.Group();const cab=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.6,2.4),M(col));cab.position.set(0,1.5,-3.3);g.add(cab);
   const box=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.8,6),M(0x9a9a9a,{roughness:.8}));box.position.set(0,1.9,1);g.add(box);
   const tl=new THREE.Mesh(new THREE.BoxGeometry(2,.2,.1),M(0xff2222,{emissive:0xff1111,emissiveIntensity:1.4}));tl.position.set(0,.8,4.05);g.add(tl);
 }else{const id=T.bus?'bus':['fiat','lada','verna'][Math.floor(Math.random()*3)];const d=Object.assign({},carDef(id));g=buildCar(d,{},col);T.len=d.len;T.w=d.w}
 scene.add(g);return{g,len:T.len,w:T.w,spd:T.spd?lerp(T.spd[0],T.spd[1],Math.random()):lerp(14,26,Math.random())};
}
function startRun(){
 traffic.forEach(t=>scene.remove(t.g));traffic.length=0;
 run={v:0,x:0,vx:0,dist:0,earn:0,nit:S.n>0?1:0,t:0,spawn:0,crash:0,near:0,hits:0,maxV:0,combo:0,toast:0};
 PT.rpm=900;PT.boost=0;PT.gear=0;
 car.rotation.set(0,0,0);car.position.set(0,0,0);
 snd.setBuild(S);
}
function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.opacity=0,700)}
function endRun(){
 const r=run;const best=Math.max(save.best||0,Math.round(r.dist));save.best=best;store();
 const el=$('res');el.querySelector('div').innerHTML=`<h2>خلصت الجولة</h2><p>المسافة: ${(r.dist/1000).toFixed(2)} كم</p><p>أعلى سرعة: ${Math.round(r.maxV*3.6)} كم/س</p><p>كسبت: 🪙 ${Math.round(r.earn)}</p><p>لحظات قريبة: ${r.near} · خبطات: ${r.hits}</p><button class="btn" id="rG">🔧 الورشة</button><button class="btn sec" id="rD">سوق تاني</button>`;
 el.classList.remove('hidden');snd.update(900,0,0,0,.016);run=null;
 $('rG').onclick=()=>{el.classList.add('hidden');setMode('garage')};$('rD').onclick=()=>{el.classList.add('hidden');setMode('drive')};
 mode='result';
}
const GR=[.2,.38,.57,.78,1];
function drive(dt){
 const r=run;if(!r)return;const s=S,top=s.topMs;
 r.t+=dt;
 const gas=input.gas||(Q.get('auto')?1:0),brake=input.brake;
 const nitroOn=input.nitro&&s.n>0&&r.nit>0&&gas;
 if(nitroOn)r.nit=Math.max(0,r.nit-dt/(2.2+s.n*1.2));else r.nit=Math.min(1,r.nit+dt*.015);
 const tm=top*(nitroOn?1.18:1);
 boostStep(s,PT.rpm,gas,dt);
 const tf=1+.28*s.t*PT.boost/(1+.28*s.t)*1.0; // ramps power as boost builds (stats include full boost)
 const base=(3+(s.hp/(1+.28*s.t)/carDef_.kg*1000)*.045)*(1+.28*s.t*PT.boost+(0));
 let a=gas?base*(1-Math.pow(r.v/tm,2.2)):0;
 if(nitroOn)a*=1.9;
 if(!gas)a-=3+r.v*.05;
 if(brake)a-=26;
 r.v=clamp(r.v+a*dt,0,tm*1.05);
 // gear/rpm
 let g=0;while(g<4&&r.v>GR[g]*top*.98)g++;PT.gear=g;
 const gtop=GR[g]*top;const idle=900,mx=s.maxRpm;
 let tr=idle+(mx-idle)*clamp(r.v/gtop,0,1)*(gas?1:.97);
 if(r.v<4&&gas)tr=Math.max(tr,idle+(mx-idle)*.45*gas);
 PT.rpm=lerp(PT.rpm,tr,Math.min(1,dt*(gas?9:5)));
 PT.thr=lerp(PT.thr,gas?1:0,Math.min(1,dt*10));
 // steering
 const steer=(input.r-input.l)||(Q.get('auto')?Math.sin(r.t*.7)*.6:0);
 const sp=clamp(r.v/12,0,1),gripF=s.grip;
 r.vx=lerp(r.vx,steer*6.5*gripF*(.35+.65*sp),Math.min(1,dt*7));
 r.x=clamp(r.x+r.vx*dt,-4.6,4.6);if(Math.abs(r.x)>=4.6)r.vx*=.3;
 r.dist+=r.v*dt;r.maxV=Math.max(r.maxV,r.v);
 r.earn+=dt*r.v*.12;
 // spawn traffic
 r.spawn-=dt;
 if(r.spawn<=0&&traffic.length<14){
  const t=mkTraffic();const lane=[-3.6,-1.9,0,1.9,3.6][Math.floor(Math.random()*5)];
  t.x=lane*.95;t.z=-240-Math.random()*40;
  if(traffic.some(o=>Math.abs(o.x-t.x)<2.4&&Math.abs(o.z-t.z)<28))scene.remove(t.g);
  else{traffic.push(t)}
  r.spawn=lerp(.9,.45,clamp(r.v/60,0,1))*(.6+Math.random()*.8);
 }
 const vw=r.v;
 for(let i=traffic.length-1;i>=0;i--){const t=traffic[i];
  t.z+=(vw-t.spd)*dt;
  if(t.hit){t.x+=t.dx*dt;t.g.rotation.y+=t.rot*dt}
  t.g.position.set(t.x,0,t.z);
  const dz=Math.abs(t.z),dx=Math.abs(t.x-r.x);
  if(!t.hit&&dz<(t.len+carDef_.len)/2*.92&&dx<(t.w+carDef_.w)/2*.9){
   t.hit=1;t.dx=(t.x>r.x?1:-1)*5;t.rot=(Math.random()-.5)*6;r.v*=.45;r.crash=.5;r.hits++;toast('خبطة!');snd.ok&&snd.burst('lowpass',300,1,.35,.9);
  }
  if(!t.hit&&!t.near&&dz<2.2&&dx<(t.w+carDef_.w)/2+.9&&dx>=(t.w+carDef_.w)/2*.9&&r.v>18){t.near=1;r.near++;r.earn+=30;r.nit=Math.min(1,r.nit+.08);toast('كلمة بالمللي +30');}
  if(t.z>30||t.z<-320||Math.abs(t.x)>12){scene.remove(t.g);traffic.splice(i,1)}
 }
 // scroll world
 const dz=r.v*dt;
 dashes.forEach(d=>{d.position.z+=dz;if(d.position.z>12)d.position.z-=420});
 lamps.forEach(d=>{d.position.z+=dz;if(d.position.z>25)d.position.z-=420});
 blds.forEach(d=>{d.position.z+=dz;if(d.position.z>40)d.position.z-=440});
 // car visual
 car.position.x=r.x;car.rotation.y=-r.vx*.03;car.rotation.z=-r.vx*.012;
 car.userData.wheels.forEach(w=>w.rotation.x-=r.v*dt/.33);
 const shake=r.crash>0?r.crash*.25:0;r.crash=Math.max(0,r.crash-dt);
 const fov=62+clamp(r.v/top,0,1.2)*14+(nitroOn?10:0);
 const portrait=innerHeight>innerWidth;
 cam.fov=fov;cam.updateProjectionMatrix();
 cam.position.set(r.x*.6+(Math.random()-.5)*shake,(portrait?3.4:2.7)+(Math.random()-.5)*shake+Math.sin(r.t*30)*clamp(r.v/80,0,1)*.01,portrait?9.4:7.6);
 cam.lookAt(r.x*.4,1.1,-12);
 // sound
 snd.update(PT.rpm,PT.thr,PT.boost,nitroOn,dt);
 flameTick(dt,nitroOn);
 // HUD
 $('spd').textContent=Math.round(r.v*3.6);$('gear').textContent=PT.gear+1;
 $('rpmf').style.width=(clamp(PT.rpm/s.maxRpm,0,1)*100)+'%';$('boostf').style.width=(PT.boost*100)+'%';$('nitrof').style.width=(r.nit*100)+'%';
 $('dist').textContent=Math.round(r.dist)+' م';
 save.coins+=0; // coins credited on exit
 r.credit=(r.credit||0);
 const gain=Math.floor(r.earn)-r.credit;if(gain>0){r.credit+=gain;save.coins+=gain;$('coins').textContent=save.coins}
}
let flameT=0;
function flameTick(dt,nit){
 const f=car.userData.flame;
 if(snd.flame>0||nit){flameT=nit?.12:.12;snd.flame=0}
 flameT=Math.max(0,flameT-dt);const k=flameT>0?(nit?1.6:1+Math.random()):0;f.scale.set(k,k,1);
}

/* ---------- garage anim ---------- */
let gAng=0;
function garage(dt){
 gAng+=dt*.35;
 car.position.set(0,0,0);car.rotation.set(0,gAng,0);
 const port=innerHeight>innerWidth;
 cam.fov=port?50:45;cam.updateProjectionMatrix();
 cam.position.set(0,port?3.8:2.4,port?15:9.5);cam.lookAt(0,port?-1.9:.7,0);
 if(revAuto>0){revAuto-=dt}
 const hold=revHeld||revAuto>0;
 const s=S;
 const tgt=hold?s.maxRpm*.97:900;
 PT.rpm=lerp(PT.rpm,tgt,Math.min(1,dt*(hold?2.2:3.5)));
 PT.thr=lerp(PT.thr,hold?1:0,Math.min(1,dt*12));
 boostStep(s,PT.rpm,PT.thr,dt);
 snd.update(PT.rpm,PT.thr,PT.boost,false,dt);
 flameTick(dt,false);
 if(PT.thr>.5&&s.e>=0)car.position.x=(Math.random()-.5)*.01*PT.thr;
}
function idleMenu(dt){gAng+=dt*.3;car.rotation.y=gAng;car.position.set(0,0,0);cam.fov=45;cam.updateProjectionMatrix();const port=innerHeight>innerWidth;cam.position.set(0,port?3.6:2.3,port?15:9);cam.lookAt(0,port?-1.2:.8,0);}

/* ---------- main loop ---------- */
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
let last=performance.now();
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(mode==='drive')drive(dt);else if(mode==='garage')garage(dt);else idleMenu(dt);
 renderer.render(scene,cam);requestAnimationFrame(loop);
}
showCar();$('coins').textContent=save.coins;
setMode(Q.get('screen')||'menu');
if(Q.get('mods')){const b=build(save.cur);b.mods={engine:2,turbo:2,exhaust:3,intake:1,ecu:2,tires:1,nitro:1,body:2};showCar();if(mode==='garage')renderGarage()}
if(Q.get('car')&&save.own[Q.get('car')]||Q.get('car')){const id=Q.get('car');if(!save.own[id]){const c=carDef(id);save.own[id]={mods:{},color:c.color}}save.cur=id;showCar();if(Q.get('mods')){build(id).mods={engine:2,turbo:2,exhaust:3,intake:1,ecu:2,tires:1,nitro:1,body:2};showCar()}if(mode==='garage')renderGarage()}
if(Q.get('tab')){tab=Q.get('tab');if(mode==='garage')renderGarage()}
window.onerror=(m,u,l)=>{document.title='ERR '+m+' @'+l};
if(Q.get('audio'))snd.init();
if(Q.get('step')&&mode==='drive'){for(let i=0;i<+Q.get('step');i++)drive(1/30)}
if(Q.get('audio')){document.title='OK audio='+snd.ok+' nodes freq='+(snd.o?snd.o[0].o.frequency.value.toFixed(1):'-')+' rpm='+PT.rpm.toFixed(0)}
window.__t={snd,PT,get run(){return run}};
requestAnimationFrame(loop);
