// Starts the game and keeps each player's progress on this device.
const Main=(()=>{const KEY='skyhatch-save';let all={players:{},last:null},t,text=null,asleep=false,warned=false;
// a save we can't use is kept to one side, never written over
function read(){let raw=null;try{raw=localStorage.getItem(KEY)}catch{return}if(raw===null||raw===text)return false;let s=null,odd=false;try{s=JSON.parse(raw)}catch{}
 if(!s||!s.players)odd=true;else for(const a in s.players){const p=s.players[a];if(!p||!['items','dragons','eggs','isl'].every(k=>Array.isArray(p[k]))||!(p.lvl>0)||!(p.next>0)){odd=true;delete s.players[a]}else s.players[a]={...Core.fresh(a),...p}}
 if(odd)try{localStorage.setItem(KEY+'-backup',raw)}catch{}
 if(s&&s.players){all=s;text=raw}return true}
// the same game open twice: carry on from whichever was played last
function adopt(){const a=Core.s&&Core.s.avatar,old=Core.s;if(!read()){Core.s=old;return}Core.s=a?all.players[a]||old:null;if(a){all.players[a]=Core.s;Core.run();UI.refresh()}}
const write=()=>{if(asleep)return;if(Core.s){Core.s.seen=Date.now();all.players[Core.s.avatar]=Core.s;all.last=Core.s.avatar}try{text=JSON.stringify(all);localStorage.setItem(KEY,text)}catch{if(!warned&&Core.s){warned=true;UI.toast('This device is not letting the game save')}}};
const save=()=>{clearTimeout(t);t=setTimeout(write,250)};
function play(a){write();World.reset();UI.reset();Core.s=all.players[a]||Core.fresh(a);Core.run();all.players[a]=Core.s;UI.close();document.getElementById('hud').hidden=false;World.select(null);World.sync();UI.refresh();write();World.goto(985,560)}
function wipe(){const a=Core.s.avatar;World.reset();UI.reset();all.players[a]=Core.fresh(a);Core.s=all.players[a];UI.close();World.sync();UI.refresh();write()}
async function start(){const D={},V=window.BUILD?'?v='+BUILD:'';await Promise.all(['elements','moves','dragons','items','rules','goals','battles','art','rigs'].map(async f=>D[f]=await(await fetch(`data/${f}.json${V}`)).json()));
 Core.init(D,UI.on);try{await Promise.race([Promise.all([document.fonts.load('600 20px "Baloo 2"'),document.fonts.load('800 20px "Baloo 2"')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 await Art.init(D);read();Core.s=null;await World.init();Object.assign(World.hooks,{tap:UI.tap,island:UI.island,nothing:UI.nothing,ghost:()=>UI.bar()});
 if(all.last&&all.players[all.last])play(all.last);else{Core.s=Core.fresh('fire');World.sync();Core.s=null;UI.showPlayers()}
 setInterval(()=>{if(Core.s&&!document.hidden){Core.run();World.sync();UI.clock()}},250);setInterval(write,10000);
 addEventListener('pagehide',write);document.addEventListener('visibilitychange',()=>{if(document.hidden){write();asleep=true}else{asleep=false;adopt()}});addEventListener('storage',e=>{if(e.key==KEY&&!asleep)adopt()});
 const w=document.getElementById('wait');w.style.opacity=0;setTimeout(()=>w.remove(),500);if(!location.hash.includes('still'))World.run();window.READY=1}
start().catch(e=>{document.querySelector('#wait span').textContent='Sorry, the game could not load. Please refresh.';console.error(e)});
return{play,wipe,save,write,saves:()=>all.players}})();
