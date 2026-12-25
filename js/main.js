// Starts the game and keeps each player's progress on this device.
const Main=(()=>{const KEY='skyhatch-save';let all={players:{},last:null},t;
const read=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.players)all=s}catch{}};
const write=()=>{if(Core.s){Core.s.seen=Date.now();all.players[Core.s.avatar]=Core.s;all.last=Core.s.avatar}try{localStorage.setItem(KEY,JSON.stringify(all))}catch{}};
const save=()=>{clearTimeout(t);t=setTimeout(write,250)};
function play(a){write();World.stop();Core.s=all.players[a]||Core.fresh(a);Core.run();all.players[a]=Core.s;UI.close();document.getElementById('hud').hidden=false;World.select(null);World.sync();UI.refresh();write();World.goto(985,560)}
function wipe(){const a=Core.s.avatar;all.players[a]=Core.fresh(a);Core.s=all.players[a];UI.close();World.sync();UI.refresh();write()}
async function start(){const D={},V=window.BUILD?'?v='+BUILD:'';await Promise.all(['elements','moves','dragons','items','rules','goals','battles','art','rigs'].map(async f=>D[f]=await(await fetch(`data/${f}.json${V}`)).json()));
 Core.init(D,UI.on);try{await Promise.race([Promise.all([document.fonts.load('600 20px "Baloo 2"'),document.fonts.load('800 20px "Baloo 2"')]),new Promise(r=>setTimeout(r,2500))])}catch{}
 await Art.init(D);read();await World.init();Object.assign(World.hooks,{tap:UI.tap,island:UI.island,nothing:UI.nothing,ghost:()=>UI.bar()});
 if(all.last&&all.players[all.last])play(all.last);else{Core.s=Core.fresh('fire');World.sync();Core.s=null;UI.showPlayers()}
 setInterval(()=>{if(Core.s&&!document.hidden){Core.run();World.sync();UI.clock()}},250);setInterval(write,10000);
 for(const e of['pagehide','visibilitychange'])addEventListener(e,()=>{if(e=='pagehide'||document.hidden)write()});
 const w=document.getElementById('wait');w.style.opacity=0;setTimeout(()=>w.remove(),500);if(!location.hash.includes('still'))World.run();window.READY=1}
start().catch(e=>{document.querySelector('#wait span').textContent='Sorry, the game could not load. Please refresh.';console.error(e)});
return{play,wipe,save,write,saves:()=>all.players}})();
