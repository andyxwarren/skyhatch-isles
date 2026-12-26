// Starts the game and keeps each player's progress on this device.
const Main=(()=>{const KEY='skyhatch-save';let all={players:{},last:null},t,text=null,asleep=false,warned=false;
// players[picture] is the game being played; that player's other saved games wait on shelf[picture]. Each has its own slot number.
const MAX=6,usable=p=>!!p&&['items','dragons','eggs','isl'].every(k=>Array.isArray(p[k]))&&p.lvl>0&&p.next>0;
const full=(p,a)=>{const old=Core.s,f={...Core.fresh(a),...p,avatar:a};Core.s=old;return f};
// a save we can't use is kept to one side, never written over
function read(){let raw=null;try{raw=localStorage.getItem(KEY)}catch{return}if(raw===null||raw===text)return false;let s=null,odd=false;try{s=JSON.parse(raw)}catch{}
 if(!s||!s.players)odd=true;else for(const a in s.players){const p=s.players[a];if(!usable(p)){odd=true;delete s.players[a]}else s.players[a]=full(p,a)}
 if(s&&s.players){const S=s.shelf||{};s.shelf={};for(const a in S){const L=(Array.isArray(S[a])?S[a]:[]).filter(p=>usable(p)||(odd=true,false));if(L.length)s.shelf[a]=L.map(p=>full(p,a))}}
 if(odd)try{localStorage.setItem(KEY+'-backup',raw)}catch{}
 if(s&&s.players){all=s;text=raw}return true}
const slot=p=>p.slot||1;
// the same game open twice: carry on from whichever was played last
function adopt(){const a=Core.s&&Core.s.avatar,old=Core.s;if(!read()){Core.s=old;return}Core.s=a?all.players[a]||old:null;if(a&&slot(Core.s)!=slot(old)){World.reset();UI.reset();UI.close()}if(a){all.players[a]=Core.s;Core.run();UI.refresh()}}
const write=()=>{if(asleep)return;if(Core.s){Core.s.seen=Date.now();all.players[Core.s.avatar]=Core.s;all.last=Core.s.avatar}try{text=JSON.stringify(all);localStorage.setItem(KEY,text);return true}catch{if(!warned&&Core.s){warned=true;UI.toast('This device is not letting the game save')}}};
const save=()=>{clearTimeout(t);t=setTimeout(write,250)};
function play(a){write();World.reset();UI.reset();Core.s=all.players[a]||Core.fresh(a);Core.run();all.players[a]=Core.s;UI.close();document.getElementById('hud').hidden=false;World.select(null);World.sync();UI.refresh();write();World.goto(985,560)}
function wipe(){const a=Core.s.avatar,n=slot(Core.s);World.reset();UI.reset();all.players[a]=Core.fresh(a);all.players[a].slot=n;Core.s=all.players[a];UI.close();World.sync();UI.refresh();write()}
// ---- several saved games for each player
const shelf=a=>(all.shelf||={})[a]||=[];
const games=(a=Core.s.avatar)=>[all.players[a],...shelf(a)].filter(Boolean).sort((x,y)=>slot(x)-slot(y));
const free=a=>{const used=games(a).map(slot);for(let i=1;i<=MAX;i++)if(!used.includes(i))return i;return 0};
// put another game on the table and the present one on the shelf
function swap(a,next){write();const now=all.players[a];shelf(a);if(now)all.shelf[a].push(now);all.shelf[a]=all.shelf[a].filter(p=>p!==next);delete next.copy;all.players[a]=next;Core.s=null;play(a)}
function load(n){const p=shelf(Core.s.avatar).find(p=>slot(p)==n);if(p)swap(Core.s.avatar,p)}
function another(){const a=Core.s.avatar,n=free(a);if(!n)return false;const old=Core.s,f=Core.fresh(a);Core.s=old;f.slot=n;swap(a,f);return n}
function copy(){const a=Core.s.avatar,n=free(a);if(!n)return false;Core.s.seen=Date.now();shelf(a).push({...JSON.parse(JSON.stringify(Core.s)),slot:n,copy:slot(Core.s)});return write()&&n}
function drop(n){const a=Core.s.avatar;all.shelf[a]=shelf(a).filter(p=>slot(p)!=n);write()}
// a saved game as a file, to keep or to move to another device
const KIND='skyhatch-isles-game';
function toFile(n){write();const p=games().find(p=>slot(p)==n);if(!p)return;const d=new Date(p.seen||Date.now()),two=x=>String(x).padStart(2,'0');
 return new File([JSON.stringify({kind:KIND,v:1,game:p})],`skyhatch-${p.avatar}-game-${n}-${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}.json`,{type:'application/json'})}
const plain=(x,deep=0)=>x===null||typeof x=='boolean'||typeof x=='number'&&isFinite(x)||typeof x=='string'&&/^[\w:. -]{0,40}$/.test(x)||deep<6&&typeof x=='object'&&Object.entries(x).every(([k,v])=>/^[\w:. -]{1,40}$/.test(k)&&plain(v,deep+1));
// -> the player and slot it went to, or the reason it could not be used
function fromFile(txt){const no=msg=>({msg});let f;try{f=JSON.parse(txt)}catch{}const p=f&&f.kind==KIND&&f.game;const R=Core.D;
 if(!p||!usable(p)||!plain(p)||!R.rules.avatars.includes(p.avatar)||!p.items.every(o=>o&&R.items[o.t])||!p.dragons.every(d=>d&&R.dragons[d.kind]&&d.lvl>0&&d.lvl<=R.rules.maxLevel)||!p.eggs.every(e=>e&&R.dragons[e.kind]))return no('That is not a Skyhatch Isles saved game');
 const a=p.avatar,n=free(a);if(!n)return no('That player already has '+MAX+' saved games. Delete one first');
 write();const g=full(p,a);g.slot=n;swap(a,g);return{a,n}}
async function start(){const D={},V=window.BUILD?'?v='+BUILD:'';await Promise.all(['elements','moves','dragons','items','rules','goals','battles','art','rigs'].map(async f=>D[f]=await(await fetch(`data/${f}.json${V}`)).json()));
 Core.init(D,UI.on);try{await Promise.race([Promise.all([document.fonts.load('600 20px "Baloo 2"'),document.fonts.load('800 20px "Baloo 2"')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 await Art.init(D);read();Core.s=null;await World.init();Object.assign(World.hooks,{tap:UI.tap,island:UI.island,nothing:UI.nothing,ghost:()=>UI.bar()});
 if(all.last&&all.players[all.last])play(all.last);else{Core.s=Core.fresh('fire');World.sync();Core.s=null;UI.showPlayers()}
 setInterval(()=>{if(Core.s&&!document.hidden){Core.run();World.sync();UI.clock()}},250);setInterval(write,10000);
 addEventListener('pagehide',write);document.addEventListener('visibilitychange',()=>{if(document.hidden){write();asleep=true}else{asleep=false;adopt()}});addEventListener('storage',e=>{if(e.key==KEY&&!asleep)adopt()});
 const w=document.getElementById('wait');w.style.opacity=0;setTimeout(()=>w.remove(),500);if(!location.hash.includes('still'))World.run();window.READY=1}
start().catch(e=>{document.querySelector('#wait span').textContent='Sorry, the game could not load. Please refresh.';console.error(e)});
return{play,wipe,save,write,saves:()=>all.players,MAX,slot,games,free,load,another,copy,drop,toFile,fromFile}})();
