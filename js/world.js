// Draws the sky, islands, buildings and dragons, and handles dragging, zooming and tapping.
const World=(()=>{
const HW=67,HH=35,OX=985,OY=112;            // half a square, and the top corner of the grid
const GROW=(13+1)/12,MX=OX,MY=OY+12*HH;       // the painting was made for 12 squares each way; now there are 14
let app,sky,back,world,front,W=0,H=0,T=0,paused=false,mode=null,sel=null;
const isles=[],views=new Map(),clouds=[],pool=[],texts=[];let sparks,floats,ghost,tiles,ring;
const cam={x:985,y:560,z:1,vx:0,vy:0},hooks={};let minZ=.2,maxZ=2;
const rnd=(a,b)=>a+Math.random()*(b-a),I=()=>Core.D.rules.islands;
const iso=(isl,x,y)=>[I()[isl].x+OX+(x-y)*HW,I()[isl].y+OY+(x+y)*HH];
const grid=(isl,X,Y)=>{const a=(X-I()[isl].x-OX)/HW,b=(Y-I()[isl].y-OY)/HH;return[(a+b)/2,(b-a)/2]};
const spr=(t,x=0,y=0,s=1)=>{const p=new PIXI.Sprite(Art.tex[t]);p.anchor.set(.5);p.position.set(x,y);p.scale.set(s);return p};

async function init(){app=new PIXI.Application();
 await app.init({resizeTo:window,background:'#4db4ee',antialias:false,resolution:Math.min(2,devicePixelRatio||1),autoDensity:true,preference:'webgl',autoStart:false});
 document.getElementById('stage').append(app.canvas);
 sky=new PIXI.Sprite(Art.tex.sky);back=new PIXI.Container();world=new PIXI.Container();front=new PIXI.Container();app.stage.addChild(sky,back,world,front);
 [[-900,-500,1],[200,-620,.9],[1200,-560,1.2],[2300,-700,1],[3300,-300,1.3],[-1800,-200,1.2],[-700,700,1.4],[2700,650,1.5],[900,1250,1.7],[-2200,900,1.6],[4000,900,1.6]].forEach(([x,y,s],i)=>{const c=spr(i%2?'i-cloud-b':'i-cloud-a',x,y);c.scale.set(s*430/c.texture.width);c.alpha=.85;back.addChild(c);clouds.push({c,v:5+i%3*3})});
 [[-300,1330,1.6],[900,1560,2],[2200,1420,1.8],[-1500,1500,2],[3500,1400,2]].forEach(([x,y,s],i)=>{const c=spr(i%2?'i-cloud-a':'i-cloud-b',x,y);c.scale.set(s*430/c.texture.width);c.alpha=.93;front.addChild(c);clouds.push({c,v:9+i%2*5})});
 for(const d of I()){const c=new PIXI.Container(),p=new PIXI.Sprite(Art.tex.island);p.scale.set(GROW);p.position.set(d.x+MX*(1-GROW),d.y+MY*(1-GROW));c.addChild(p);
  const fall=[];for(let i=0;i<10;i++){const f=spr('glow');f.blendMode='add';f.tint=0xdff6ff;c.addChild(f);fall.push({f,x:d.x+MX+(rnd(1520,1572)-MX)*GROW,y:d.y,t:Math.random(),v:rnd(.5,.9),w:rnd(6,12)})}
  const shades=new PIXI.Container(),things=new PIXI.Container();things.sortableChildren=true;
  const lock=new PIXI.Container();const l=spr('lock',0,0,1.5);const tx=new PIXI.Text({text:'',style:{fontFamily:'Baloo 2, Trebuchet MS, sans-serif',fontSize:64,fontWeight:'700',fill:'#fff',stroke:{color:'#5a3413',width:12}}});tx.anchor.set(.5,0);tx.y=110;lock.addChild(l,tx);lock.position.set(d.x+OX,d.y+470);
  isles.push({c,p,fall,shades,things,lock,tx,d});world.addChild(c);c.addChild(shades,things,lock)}
 tiles=new PIXI.Graphics();ring=new PIXI.Graphics();sparks=new PIXI.Container();floats=new PIXI.Container();world.addChild(sparks,floats);
 fit(true);app.renderer.on('resize',()=>fit());input()}

function fit(first){W=app.screen.width;H=app.screen.height;const z=Math.min(W/2300,(H-60)/1560);minZ=z*.42;maxZ=Math.max(1.6,z*4);if(first)cam.z=Math.min(maxZ,Math.max(z,Math.min(W/1400,(H-60)/1250)));sky.width=W;sky.height=H}
const clamp=()=>{cam.z=Math.min(maxZ,Math.max(minZ,cam.z));cam.x=Math.min(4500,Math.max(-2500,cam.x));cam.y=Math.min(1250,Math.max(-350,cam.y))};
function zoomAt(k,x,y){const z=cam.z;cam.z=Math.min(maxZ,Math.max(minZ,z*k));const f=1/z-1/cam.z;cam.x+=(x-W/2)*f;cam.y+=(y-H/2)*f;clamp()}
const toWorld=(x,y)=>[cam.x+(x-W/2)/cam.z,cam.y+(y-H/2)/cam.z],toScreen=(x,y)=>[(x-cam.x)*cam.z+W/2,(y-cam.y)*cam.z+H/2];
let glide=null;const goto=(x,y,z)=>{glide={x,y,z:z||cam.z,t:0,fx:cam.x,fy:cam.y,fz:cam.z}};

// ---- fingers
function input(){const cv=app.canvas,pts=new Map();let moved=0,last=0,grab=false;hooks.pts=pts;
 cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,[e.clientX,e.clientY]);glide=null;if(pts.size==1){moved=0;grab=mode&&onGhost(e.clientX,e.clientY)}cam.vx=cam.vy=0});
 cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const n=[e.clientX,e.clientY];
  if(pts.size==1){const dx=n[0]-p[0],dy=n[1]-p[1];moved+=Math.hypot(dx,dy);
   if(grab){const w=toWorld(...n);dragGhost(...w)}
   else if(moved>9){cam.x-=dx/cam.z;cam.y-=dy/cam.z;const dt=Math.max(4,e.timeStamp-last)/1000;cam.vx=cam.vx*.6-dx/cam.z/dt*.4;cam.vy=cam.vy*.6-dy/cam.z/dt*.4;clamp()}}
  else if(pts.size==2){moved=99;const o=[...pts].find(([i])=>i!=e.pointerId)[1],a=Math.hypot(p[0]-o[0],p[1]-o[1]),b=Math.hypot(n[0]-o[0],n[1]-o[1]);cam.x-=(n[0]-p[0])/2/cam.z;cam.y-=(n[1]-p[1])/2/cam.z;if(a>5)zoomAt(b/a,(n[0]+o[0])/2,(n[1]+o[1])/2)}
  last=e.timeStamp;pts.set(e.pointerId,n)});
 const up=e=>{if(!pts.delete(e.pointerId))return;if(!pts.size&&moved<=9&&e.type=='pointerup')tap(e.clientX,e.clientY);if(e.timeStamp-last>80||grab)cam.vx=cam.vy=0;grab=false};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();glide=null;zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false});
 document.addEventListener('gesturestart',e=>e.preventDefault())}
// Which building is under the finger? Painted pixels win, then the squares it stands on, then its rough outline.
const dragonAt=(v,X,Y)=>{let d=null;for(const q of v.dragons.values()){if(!q.d)continue;const r=q.tall;if(Math.abs(X-v.x-q.px)<r*.42&&Y<v.y+q.py+10&&Y>v.y+q.py-r*.95)if(!d||q.py>d.py)d=q}return d};
function under(X,Y){let best=null,z=-1e9;
 for(const v of views.values()){if(v.badge&&v.badge.visible&&Math.hypot(X-v.x,Y-(v.badge.y+v.y-34))<62)return{v,badge:true};
  const s=v.a,inBox=Math.abs(X-(v.x+(0.5-s.cx)*s.w))<s.w*.42&&Y<v.y+s.h*(1-s.cy)*.92&&Y>v.y-s.h*s.cy*.92,g=grid(v.o.isl,X,Y),n=v.n,on=g[0]>=v.o.x&&g[0]<v.o.x+n&&g[1]>=v.o.y&&g[1]<v.o.y+n;
  const score=v.y+(dragonAt(v,X,Y)||Art.solid(Core.D.items[v.o.t].art,(X-v.x)/s.w+s.cx,(Y-v.y)/s.h+s.cy)?2e4:on?1e4:0);if((inBox||on||score>1e4+5e3)&&score>z){z=score;best=v}}
 if(best)return{v:best,dragon:dragonAt(best,X,Y)}}
function tap(x,y){const[X,Y]=toWorld(x,y);if(mode){dragGhost(X,Y);return}
 const u=under(X,Y);if(u)return hooks.tap(u.v.o,u.dragon&&u.dragon.id,u.badge);
 for(const i of isles)if(!Core.s.isl.includes(i.d.id)&&Math.abs(X-i.d.x-OX)<1040&&Math.abs(Y-i.d.y-560)<550)return hooks.island(i.d);
 hooks.nothing()}

// ---- putting things down
const drawTiles=()=>{tiles.clear();if(!mode)return;const{isl,x,y,n,ok}=mode;
 const g=(a,b,c,d)=>{const p=[iso(isl,a,b),iso(isl,c,b),iso(isl,c,d),iso(isl,a,d)].flat();return p};
 const{LO,HI}=Core;for(let i=LO;i<=HI;i++){tiles.moveTo(...iso(isl,i,LO)).lineTo(...iso(isl,i,HI)).moveTo(...iso(isl,LO,i)).lineTo(...iso(isl,HI,i))}tiles.stroke({color:0xffffff,width:2.5,alpha:.38});
 tiles.poly(g(x,y,x+n,y+n)).fill({color:ok?0x4dff5c:0xff3b30,alpha:.5}).stroke({color:ok?0xeaffea:0xffdad6,width:5,alpha:.9})};
function dragGhost(X,Y){let isl=mode.isl,best=1e9;for(const i of Core.s.isl){const d=Math.hypot(X-I()[i].x-OX,(Y-I()[i].y-530)*1.8);if(d<best){best=d;isl=i}}
 const n=mode.n,g=grid(isl,X,Y),{LO,HI}=Core,x=Math.max(LO,Math.min(HI-n,Math.round(g[0]-n/2))),y=Math.max(LO,Math.min(HI-n,Math.round(g[1]-n/2)));Object.assign(mode,{isl,x,y});place()}
function place(){mode.ok=Core.fits(mode.t,mode.isl,mode.x,mode.y,mode.id);const[X,Y]=iso(mode.isl,mode.x+mode.n/2,mode.y+mode.n/2);ghost.position.set(X,Y);ghost.tint=mode.ok?0xffffff:0xff9c94;const i=isles[mode.isl].c;i.addChildAt(tiles,i.getChildIndex(isles[mode.isl].things));i.addChild(ghost);drawTiles();hooks.ghost&&hooks.ghost(mode)}
const onGhost=(x,y)=>{const[X,Y]=toWorld(x,y);return Math.abs(X-ghost.x)<mode.a.w*.5&&Math.abs(Y-ghost.y+mode.a.h*.2)<mode.a.h*.6};
function start(t,id){stop();const d=Core.D.items[t],a=Art.man[d.art],n=d.size,o=id&&Core.item(id);mode={t,id,n,a};ghost=new PIXI.Sprite(Art.tex[d.art]);ghost.anchor.set(a.cx,a.cy);ghost.scale.set(a.w/ghost.texture.width);ghost.alpha=.85;
 if(o){Object.assign(mode,{isl:o.isl,x:o.x,y:o.y});const v=views.get(id);if(v)v.c.alpha=.25}
 else{const[X,Y]=[cam.x,cam.y];let isl=0,b=1e9;for(const i of Core.s.isl){const q=Math.abs(X-I()[i].x-OX);if(q<b){b=q;isl=i}}
  const g=grid(isl,X,Y);let best=null;for(let y=Core.LO;y+n<=Core.HI;y++)for(let x=Core.LO;x+n<=Core.HI;x++)if(Core.fits(t,isl,x,y)){const q=Math.hypot(x+n/2-g[0],y+n/2-g[1]);if(!best||q<best[2])best=[x,y,q]}
  Object.assign(mode,{isl,x:best?best[0]:4,y:best?best[1]:4});const c=iso(isl,mode.x+n/2,mode.y+n/2);goto(c[0],c[1]-20)}
 place()}
function stop(){if(!mode)return;const v=mode.id&&views.get(mode.id);if(v)v.c.alpha=1;mode=null;ghost.destroy();ghost=null;tiles.clear()}

// ---- matching the picture to the game
const TALL=s=>Core.D.rules.stages.find(x=>x.id==s).size,SPOTS={1:[[0,16]],2:[[-62,8],[62,14]],3:[[-78,0],[72,-2],[0,36]],4:[[-84,2],[84,4],[-6,-18],[2,42]]};
function sync(){const s=Core.s,live=new Set();
 for(const i of isles){const own=s.isl.includes(i.d.id);i.lock.visible=!own;i.p.tint=own?0xffffff:0x9fc4dc;const t=s.lvl<i.d.lvl?'Level '+i.d.lvl:'Tap to unlock';if(i.tx.text!=t)i.tx.text=t}
 for(const o of s.items){live.add(o.id);let v=views.get(o.id);const d=Core.D.items[o.t],a=Art.man[d.art];
  if(!v){v={o,a,n:d.size,c:new PIXI.Container(),dragons:new Map(),wob:0,ph:rnd(0,6),born:T,plant:['tree','pine','bush'].includes(d.art)};v.s=new PIXI.Sprite(Art.tex[d.art]);v.s.anchor.set(a.cx,a.cy);v.k=a.w/v.s.texture.width;v.s.scale.set(v.k);v.c.addChild(v.s);
   v.sh=spr('shade');v.sh.width=a.w*(d.size>1?1.12:1);v.sh.height=v.sh.width*.5;v.bar=new PIXI.Graphics();v.bar.y=-a.h*a.cy-6;v.c.addChild(v.bar);views.set(o.id,v)}
  v.o=o;const[x,y]=iso(o.isl,o.x+v.n/2,o.y+v.n/2);v.x=x;v.y=y;v.c.position.set(x,y);v.c.zIndex=y;v.sh.position.set(x,y+4);const i=isles[o.isl];if(v.c.parent!=i.things){i.things.addChild(v.c);i.shades.addChild(v.sh)}
  if(d.kind=='habitat')syncDragons(v);if(d.kind=='hatchery')syncEggs(v);if(d.kind=='farm')syncCrop(v)}
 for(const[id,v]of views)if(!live.has(id)){v.c.destroy({children:true});v.sh.destroy();views.delete(id)}
 mark()}
// another player's things have the same numbers, so start with a clean picture
function reset(){stop();select(null);for(const v of views.values()){v.c.destroy({children:true});v.sh.destroy()}views.clear();for(const t of texts.splice(0))t.c.destroy({children:true})}
function syncDragons(v){const T0=Core.tenants(v.o),spots=SPOTS[Math.max(1,T0.length)];const keep=new Set();
 T0.forEach((d,i)=>{const st=Core.stage(d),key=st;keep.add(d.id);let q=v.dragons.get(d.id);if(!q||q.st!=key){const old=q;q={id:d.id,st:key,tall:TALL(st)};v.dragons.set(d.id,q);
   Art.dragon(d.kind,st,q.tall).then(D=>{if(old&&old.d){old.d.destroy();old.shade.destroy();if(old.aura)old.aura.destroy()}if(v.dragons.get(d.id)!==q||v.c.destroyed){D.destroy();return}q.d=D;D.sh=undefined;q.shade=spr('shade');q.shade.width=D.s.shadow[0]*D.k*1.25;q.shade.height=q.shade.width*.32;v.c.addChildAt(q.shade,1);if(st=='mighty'||st=='legend'){q.aura=spr('glow');q.aura.blendMode='add';q.aura.tint=st=='legend'?0xffd34d:parseInt(Core.D.elements[Core.D.dragons[d.kind].el[0]].color.slice(1),16);q.aura.width=q.tall*1.7;q.aura.height=q.tall*1.35;q.aura.position.set(0,0);v.c.addChildAt(q.aura,2)}v.c.addChild(D.view);q.face=i%2?-1:1;arrange(v);if(old)D.hop()}).catch(()=>{})}
  [q.px,q.py]=spots[i]||[0,0]});
 for(const[id,q]of v.dragons)if(!keep.has(id)){if(q.d){q.d.destroy();q.shade.destroy();if(q.aura)q.aura.destroy()}v.dragons.delete(id)}arrange(v)}
function arrange(v){const l=[...v.dragons.values()].filter(q=>q.d).sort((a,b)=>a.py-b.py);l.forEach((q,i)=>{q.d.view.position.set(q.px,q.py);q.d.face=q.px>5?1:-1;if(v.dragons.size==1)q.d.face=1;q.shade.position.set(q.px,q.py-2);if(q.aura){q.aura.position.set(q.px,q.py-q.tall*.45);v.c.setChildIndex(q.aura,v.c.children.length-1)}v.c.setChildIndex(q.d.view,v.c.children.length-1)});if(v.badge)v.c.setChildIndex(v.badge,v.c.children.length-1)}
function syncEggs(v){const nests=[[17,24],[120,-18],[-105,2],[-48,34]];v.eggs||=new Map();const keep=new Set();Core.s.eggs.forEach((e,i)=>{keep.add(e.id);let q=v.eggs.get(e.id);if(!q){q={};v.eggs.set(e.id,q);Art.dragon(e.kind,'egg',62).then(D=>{if(v.eggs.get(e.id)!==q||v.c.destroyed)return D.destroy();q.d=D;v.c.addChild(D.view);D.view.position.set(...nests[q.i])})}q.i=i;q.e=e;if(q.d)q.d.view.position.set(...nests[i])});
 for(const[id,q]of v.eggs)if(!keep.has(id)){if(q.d)q.d.destroy();v.eggs.delete(id)}}
function syncCrop(v){const id=v.o.crop&&v.o.crop.id;if(v.cid===id)return;v.cid=id;if(v.crop){v.crop.destroy({children:true});v.crop=null}if(!id)return;v.crop=new PIXI.Container();for(const[x,y]of[[45,-22],[95,-2],[0,2],[50,22],[8,26],[58,48]].sort((a,b)=>a[1]-b[1])){const p=spr('i-'+id,x,y);p.anchor.set(.5,.9);p.k=44/Math.max(p.texture.width,p.texture.height);v.crop.addChild(p)}v.c.addChild(v.crop)}
function badge(v,n){if(v.bn===n)return;v.bn=n;if(v.badge){v.badge.destroy({children:true});v.badge=null}if(!n)return;const b=new PIXI.Container(),i=spr('i-'+n,0,-68);i.scale.set(62/Math.max(i.texture.width,i.texture.height));const u=spr('bubble',0,-55,.86);b.addChild(u,i);b.by=-v.a.h*v.a.cy*(v.n>1?.62:1)-(v.dragons.size?46:14);b.y=b.by;v.badge=b;v.c.addChild(b)}
// badges say "tap me"; bars show how long is left
function mark(){const n=Core.now();for(const v of views.values()){const o=v.o,k=Core.D.items[o.t].kind;let b=null;
  if(!Core.busy(o)){if(k=='habitat'&&Core.ripe(o))b='coin';if(k=='farm')b=o.crop?(n>=o.crop.done?'food':null):null;if(k=='cave'&&o.breed&&n>=o.breed.done)b='heart';if(k=='hatchery'&&Core.s.eggs.some(e=>n>=e.done))b='nest'}
  badge(v,b);
  const w=Core.waiting(o)||(k=='hatchery'&&Core.s.eggs.map(e=>Core.waiting(e)).filter(Boolean).sort((a,b)=>a.t-b.t)[0]);
  if(w){if(v.wt!==w.t){v.wt=w.t;v.w0=v.w0&&v.wt===w.t?v.w0:n;v.len=total(o,w)}const p=Math.max(0,Math.min(1,1-(w.t-n)/v.len));v.bar.clear().roundRect(-52,-10,104,20,10).fill(0x5a3413).roundRect(-47,-5,94,10,5).fill(0xf7e3b5).roundRect(-47,-5,Math.max(10,94*p),10,5).fill(0x6fd32f);v.bar.visible=true;v.c.setChildIndex(v.bar,v.c.children.length-1)}else if(v.bar.visible){v.bar.visible=false;v.wt=0}
  v.s.alpha=o.build&&!o.up?.72:1}}
function total(o,w){const D=Core.D,d=D.items[o.t];if(o.build)return(o.up?D.rules.habitat[o.lv+1].build:d.build)*1000||1;if(o.clear)return d.build*1000;if(o.crop)return D.rules.crops.find(c=>c.id==o.crop.id).secs*1000;if(o.breed)return D.dragons[o.breed.kind].breed*1000;const e=Core.s.eggs.find(e=>e.done==w.t);return e?D.dragons[e.kind].hatch*1000:1}
function select(o){sel=o;ring.clear();if(!o){if(ring.parent)ring.parent.removeChild(ring);return}const n=Core.D.items[o.t].size,p=[iso(o.isl,o.x,o.y),iso(o.isl,o.x+n,o.y),iso(o.isl,o.x+n,o.y+n),iso(o.isl,o.x,o.y+n)].flat();ring.poly(p).fill({color:0xffffff,alpha:.22}).stroke({color:0xfff3a8,width:6,alpha:.95});const i=isles[o.isl].c;i.addChildAt(ring,i.getChildIndex(isles[o.isl].shades))}

// ---- sparkle
function spark(x,y,vx,vy,life,size,tint,g=0,into=sparks){let s=pool.find(s=>s.life<=0);if(!s){if(pool.length>170)return;s={d:spr('glow')};s.d.blendMode='add';pool.push(s)}if(s.d.parent!=into){into.addChild(s.d);s.d.blendMode=into==sparks?'add':'normal'}Object.assign(s,{x,y,vx,vy,life,max:life,size,g});s.d.tint=tint;s.d.visible=true}
const GOLD=[0xffd34d,0xffa21f,0xfff2b0];
function burst(x,y,n=18,cols=GOLD,pow=1,into){for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(90,340)*pow;spark(x+Math.cos(a)*16,y+Math.sin(a)*16,Math.cos(a)*v,Math.sin(a)*v-110*pow,rnd(.5,1.1),rnd(16,38)*Math.sqrt(pow),cols[i%cols.length],420*pow,into)}}
function say(x,y,text,ic){const c=new PIXI.Container(),t=new PIXI.Text({text,style:{fontFamily:'Baloo 2, Trebuchet MS, sans-serif',fontSize:44,fontWeight:'700',fill:'#fffbe6',stroke:{color:'#5a2a0a',width:9}}});t.anchor.set(0,.5);c.addChild(t);let w=t.width;if(ic){const i=spr('i-'+ic);i.scale.set(50/Math.max(i.texture.width,i.texture.height));i.x=-6;t.x=24;c.addChild(i);w+=30}c.pivot.x=w/2;c.position.set(x,y);floats.addChild(c);texts.push({c,t:0,y})}
const sayAt=(o,text,ic,dy=0)=>{const v=views.get(o.id);if(v)say(v.x,v.y-v.a.h*.55+dy,text,ic)};
const at=o=>{const v=views.get(o.id);return v?[v.x,v.y]:iso(o.isl,o.x+.5,o.y+.5)};

let lite=false,slow=0,fn=0,res=0,markAt=0,odd=0;
function tick(dt){T+=dt;
 for(const s of pool)if(s.life>0){s.life-=dt;s.vy+=s.g*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const k=Math.max(0,s.life/s.max);s.d.position.set(s.x,s.y);s.d.width=s.d.height=s.size*(.4+.6*k);s.d.alpha=Math.min(1,k*1.6);if(s.life<=0)s.d.visible=false}
 if(!paused){
 if(glide){glide.t=Math.min(1,glide.t+dt*2.4);const k=step(0,1,glide.t);cam.x=glide.fx+(glide.x-glide.fx)*k;cam.y=glide.fy+(glide.y-glide.fy)*k;cam.z=glide.fz+(glide.z-glide.fz)*k;if(glide.t>=1)glide=null}
 else if(!hooks.pts.size){cam.x+=cam.vx*dt;cam.y+=cam.vy*dt;const k=Math.exp(-dt*5);cam.vx*=k;cam.vy*=k;clamp()}
 const put=(c,k)=>{const z=cam.z*(k<1?.55+.45*k:k);c.scale.set(z);c.position.set(W/2-(985+(cam.x-985)*k)*z,H/2-(560+(cam.y-560)*k)*z)};put(back,.45);put(world,1);put(front,1.12);
 for(const c of clouds){c.c.x+=c.v*dt;if(c.c.x>5200)c.c.x=-3200}
 const hw=W/2/cam.z,hh=H/2/cam.z;odd^=1;
 for(const i of isles){i.c.visible=Math.abs(i.d.x+OX-cam.x)<hw+1230&&Math.abs(i.d.y+690-cam.y)<hh+890;if(!i.c.visible)continue;for(const o of i.fall){o.t+=dt*o.v;if(o.t>1)o.t-=1;o.f.position.set(o.x,o.y+MY+(850+o.t*330-MY)*GROW);o.f.width=o.w;o.f.height=70;o.f.alpha=.5*Math.sin(o.t*Math.PI)}
  if(i.lock.visible)i.lock.y=i.d.y+470+Math.sin(T*2)*8}
 let n=0;for(const v of views.values()){const on=Math.abs(v.x-cam.x)<hw+v.a.w*.7&&Math.abs(v.y-v.a.h*.3-cam.y)<hh+v.a.h+80;v.c.visible=v.sh.visible=on;if(!on)continue;
  v.wob*=Math.exp(-dt*2.6);const age=T-v.born,pop=age<.45&&age>=0&&v.pop?1+.25*Math.sin(age/.45*Math.PI*1.5)*(1-age/.45):1;v.s.scale.set(v.k*(2-pop),v.k*pop);
  v.s.skew.x=(v.plant?Math.sin(T*1.1+v.ph)*.012:0)+v.wob*Math.sin(T*(v.plant?16:30))*(v.plant?.07:.02);
  if(v.badge)v.badge.y=v.badge.by+Math.sin(T*3.2+v.ph)*6;
  for(const q of v.dragons.values())if(q.d){n++;if(n<(lite?2:7))q.d.update(dt);else if((n&1)==odd)q.d.update(dt*2);q.shade.alpha=1-q.d.air*.5;const k=Core.D.items[v.o.t].el;const lv=({adult:1.6,mighty:3,legend:5})[q.st]||0;if(q.aura)q.aura.alpha=.5+.14*Math.sin(T*2+q.px);if(lv&&Math.random()<dt*lv)spark(v.x+q.px+rnd(-60,60),v.y+q.py-rnd(20,150),rnd(-8,8),rnd(-40,-18),rnd(.8,1.5),rnd(7,13),q.st=='legend'&&Math.random()<.6?0xffd34d:parseInt(Core.D.elements[k].color.slice(1),16))}
  if(v.crop&&v.o.crop&&Core.s){const l=total(v.o),q=Math.max(.12,Math.min(1,1-(v.o.crop.done-Core.now())/l));v.crop.children.forEach((p,i)=>{p.scale.set(p.k*(.25+.75*q));p.skew.x=Math.sin(T*2+i)*.05})}
  if(v.eggs)for(const q of v.eggs.values())if(q.d){if(Core.now()>=q.e.done&&Math.random()<dt*.8)q.d.wob=1;q.d.update(dt)}
  const k=Core.D.items[v.o.t];if(k.el=='fire'&&!v.o.build&&Math.random()<dt*4){const a=rnd(0,6.28);spark(v.x+Math.cos(a)*150,v.y+Math.sin(a)*72,rnd(-8,8),rnd(-60,-30),rnd(1,1.8),rnd(6,12),0xff8a2a)}
  if(k.kind=='cave'&&v.o.breed&&Math.random()<dt*5)spark(v.x+rnd(-40,40),v.y-rnd(0,40),rnd(-12,12),rnd(-80,-40),rnd(.8,1.4),rnd(10,20),0xff7ac0);
  if(k.kind=='boost'&&Math.random()<dt*2)spark(v.x+rnd(-40,40),v.y-rnd(20,100),0,rnd(-30,-12),1.2,rnd(8,16),0xd99bff)}
 for(const t of texts){t.t+=dt;const k=Math.min(1,.85/cam.z);t.c.scale.set(k*(t.t<.15?.6+t.t*3:1.05));t.c.y=t.y-t.t*70;t.c.alpha=Math.min(1,(1.5-t.t)*2);if(t.t>1.5)t.c.destroy({children:true})}
 for(let i=texts.length;i--;)if(texts[i].t>1.5)texts.splice(i,1);
 if(Core.s&&(markAt-=dt)<0){markAt=.25;mark()}}
 hooks.frame&&hooks.frame(dt);app.renderer.render(app.stage)}
function run(){let prev=0;const loop=now=>{const raw=(now-prev)/1000||.016,dt=Math.min(.05,raw);prev=now;requestAnimationFrame(loop);tick(dt);fn++;if(raw>.024)slow++;
 if(fn==120){res=res||app.renderer.resolution;if(slow>50&&!lite&&!document.hidden)lite=true;else if(slow>70&&res>1.25&&!document.hidden){res=Math.max(1.25,res-.35);app.renderer.resolution=res;app.renderer.resize(innerWidth,innerHeight)}fn=slow=0}};requestAnimationFrame(loop)}
return{init,reset,run,tick,sync,mark,hooks,cam,goto,start,stop,select,burst,say,sayAt,spark,at,toScreen,iso,rnd,spr,views,get mode(){return mode},get sel(){return sel},get app(){return app},get size(){return[W,H]},
 pause(p){paused=p;back.visible=world.visible=front.visible=!p},pop(id){const v=views.get(id);if(v){v.born=T;v.pop=1}},wob(id){const v=views.get(id);if(v)v.wob=1},hop(id){for(const v of views.values()){const q=v.dragons.get(id);if(q&&q.d)q.d.hop()}}}
})();
