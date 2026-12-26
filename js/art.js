// Loads pictures, and makes the few that are drawn in code.
const Art=(()=>{const tex={},wait={},rigs={};let man={};
const load=(key,url)=>wait[key]||=(async()=>{const i=new Image();i.src=Update.url(url);await i.decode();const t=PIXI.Texture.from(i);t.source.autoGenerateMipmaps=true;t.source.scaleMode='linear';return tex[key]=t})();
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=PIXI.Texture.from(c);t.source.autoGenerateMipmaps=true;return t};
const radial=(...st)=>canvas(64,64,g=>{const l=g.createRadialGradient(32,32,0,32,32,32);st.forEach(([o,c])=>l.addColorStop(o,c));g.fillStyle=l;g.fillRect(0,0,64,64)});
const EMO={coin:'🪙',food:'🍖',gem:'💎',heart:'💗',book:'📖',swords:'⚔️',shop:'🏪',goals:'📜',hammer:'🔨',trophy:'🏆','el-fire':'🔥','el-water':'💧','el-nature':'🍃','el-earth':'⛰️',berries:'🫐',melon:'🍈',pepper:'🌶️',pumpkin:'🎃',bolt:'⚡',nest:'🥚'};
// the three portraits of each dragon come in one strip; cut them up for the panels
const shots={};
async function pics(k,end,stages,sizes){const i=new Image();i.src=Update.url(`art/dragons/${k}-pics${end}.webp`);await i.decode();await Promise.all(stages.map((s,j)=>new Promise(r=>{const[w,h]=sizes[j],c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,j*300,0,w,h,0,0,w,h);c.toBlob(b=>{shots[k+s]=URL.createObjectURL(b);r()})})))}
// the later stages' portraits follow after the game has opened, one dragon at a time
async function more(){for(const k in rigs)if(rigs[k].pics2)await pics(k,'-2',['young','mighty','legend'],rigs[k].pics2).catch(()=>{})}
// is this spot of a picture painted? (0 to 1 across and down)
const masks={},M=64;
function solid(n,x,y){if(x<0||y<0||x>=1||y>=1||!tex[n])return false;if(!masks[n]){const c=document.createElement('canvas');c.width=c.height=M;const g=c.getContext('2d');g.drawImage(tex[n].source.resource,0,0,M,M);masks[n]=g.getImageData(0,0,M,M).data}return masks[n][((y*M|0)*M+(x*M|0))*4+3]>60}
async function init(D){man=D.art;Object.assign(rigs,D.rigs);
 tex.glow=radial([0,'#fff'],[.35,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']);tex.shade=radial([0,'rgba(30,20,20,.55)'],[.6,'rgba(30,20,20,.33)'],[1,'rgba(30,20,20,0)']);
 tex.sky=canvas(4,256,g=>{const l=g.createLinearGradient(0,0,0,256);l.addColorStop(0,'#1f8fe0');l.addColorStop(.55,'#6cc8f5');l.addColorStop(1,'#d6f3ff');g.fillStyle=l;g.fillRect(0,0,4,256)});
 tex.bubble=canvas(128,150,g=>{g.fillStyle='rgba(60,30,10,.28)';g.beginPath();g.ellipse(64,72,56,56,0,0,7);g.fill();g.fillStyle='#8a4a1f';g.beginPath();g.arc(64,62,56,0,7);g.moveTo(42,104);g.lineTo(64,142);g.lineTo(86,104);g.fill();const l=g.createLinearGradient(0,8,0,116);l.addColorStop(0,'#fffdf2');l.addColorStop(1,'#ffdf94');g.fillStyle=l;g.beginPath();g.arc(64,62,48,0,7);g.moveTo(50,104);g.lineTo(64,128);g.lineTo(78,104);g.fill()});
 tex.lock=canvas(128,150,g=>{g.lineWidth=16;g.strokeStyle='#5a3413';g.beginPath();g.arc(64,52,28,Math.PI,0);g.moveTo(36,52);g.lineTo(36,74);g.moveTo(92,52);g.lineTo(92,74);g.stroke();g.fillStyle='#5a3413';g.beginPath();g.rect(16,68,96,74);g.fill();g.fillStyle='#ffc53d';g.beginPath();g.rect(23,75,82,60);g.fill();g.fillStyle='#5a3413';g.beginPath();g.arc(64,99,9,0,7);g.fill();g.fillRect(60,99,8,20)});
 const files=['art/island.webp','art/far.webp'];for(const n in man)files.push(man[n].icon?`art/icons/${n}.webp`:`art/${n}.webp`);for(const k in rigs)files.push(`art/dragons/${k}-pics.webp`);
 await Update.prepare(files,(n,of)=>{const w=document.querySelector('#wait span');if(w)w.textContent=`Waking the dragons… ${n} of ${of}`});
 const jobs=[load('island','art/island.webp'),load('far','art/far.webp')];
 for(const n in man)if(!man[n].icon)jobs.push(load(n,`art/${n}.webp`));else jobs.push(load('i-'+n,`art/icons/${n}.webp`));
 for(const k in rigs)jobs.push(pics(k,'',['egg','baby','adult'],rigs[k].pics));
 await Promise.all(jobs);more();
 for(const n in EMO)if(!tex['i-'+n])tex['i-'+n]=canvas(96,96,g=>{g.font='70px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(EMO[n],48,54)});
 if(!tex['i-cloud-a'])tex['i-cloud-a']=tex['i-cloud-b']=canvas(512,256,g=>{const lay=(c,dy,k)=>{g.fillStyle=c;for(const[x,y,r]of[[130,165,58],[200,125,76],[290,112,86],[370,150,62],[250,170,70],[330,176,58],[180,178,52]]){g.beginPath();g.arc(x,y+dy,r*k,0,7);g.fill()}};lay('#a9d8f3',12,1);lay('#d8effb',4,.98);lay('#fff',-6,.93)})}
const icon=n=>man[n]?.icon?`<img class="ic" src="${Update.url(`art/icons/${n}.webp`)}" alt="">`:`<i class="ic">${EMO[n]||''}</i>`;
// a stage that isn't painted yet borrows the adult picture
const st=(s,k)=>k&&rigs[k]&&rigs[k][s]||s=='egg'||s=='baby'?s:'adult';
const pic=(k,s='adult')=>shots[k+st(s,k)]||shots[k+'adult'];
const thing=n=>Update.url(`art/${n}.webp`);
// size: height in world units
async function dragon(k,s,tall){const S=st(s,k),rig=rigs[k][S],file=rig.sheet||k,sheet=await load('dragon-'+file,`art/dragons/${file}.webp`),t={};for(const n in rig.layers)t[n]=tex[k+S+n]||=new PIXI.Texture({source:sheet.source,frame:new PIXI.Rectangle(...rig.at[n])});return new Dragon(rig,t,tall)}
return{solid,init,tex,icon,pic,thing,dragon,get man(){return man},rigs}})();
