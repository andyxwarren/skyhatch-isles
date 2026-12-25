// The battle screen: three dragons a side, one from each team in front at a time.
const Battle=(()=>{let B=null,arena,bg;const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms*(window.FAST||1)));
const el=e=>Core.D.elements[e],hex=c=>parseInt(c.slice(1),16),D=k=>Core.D.dragons[k];
async function start(l,f,ids){const app=World.app;World.pause(true);const T=Core.D.battles[l].fights[f];
 arena=new PIXI.Container();bg=new PIXI.Sprite(Art.tex.island);bg.anchor.set(.5,.38);const cl=[World.spr('i-cloud-a'),World.spr('i-cloud-b'),World.spr('i-cloud-a')];const deco=[['tree',-560,-150,1.25],['pine',-430,-205,1.2],['bush',-300,-215,1],['rock',300,-215,1],['pine',450,-190,1.35],['tree',590,-130,1.3]].map(([n,x,y,k])=>{const a=Art.man[n],q=new PIXI.Sprite(Art.tex[n]);q.anchor.set(a.cx,a.cy);q.scale.set(a.w/q.texture.width*k);q.position.set(x,y);return q});arena.addChild(...cl,bg,...deco);app.stage.addChild(arena);const fx=new PIXI.Container();
 B={l,f,name:T.name,me:ids.map(id=>{const d=Core.dragon(id);return Core.unit(d.kind,d.lvl,id)}),foe:T.team.map(([k,v])=>Core.unit(k,v)),a:0,b:0,busy:true,fx,cl,T:0,over:false,msg:''};
 $('#hud').hidden=true;UI.bar();$('#fight').hidden=false;
 const mk=async(u,side)=>{const st=Core.stage(u);u.d=await Art.dragon(u.kind,st,{baby:200,young:240,adult:285,mighty:325,legend:365}[st]);u.sh=World.spr('shade');u.sh.width=u.d.s.shadow[0]*u.d.k*1.3;u.sh.height=u.sh.width*.32;u.side=side;u.x=side<0?-900:900;u.tx=u.x;u.d.face=side<0?-1:1;u.dx=0;u.shake=0;arena.addChild(u.sh,u.d.view);u.d.view.visible=u.sh.visible=false};
 await Promise.all([...B.me.map(u=>mk(u,-1)),...B.foe.map(u=>mk(u,1))]);arena.addChild(fx);
 World.hooks.frame=frame;enter(B.me[0]);enter(B.foe[0]);draw();shout(T.name);Snd.play('level');await sleep(1300);shout('');B.busy=false;draw()}
const enter=u=>{u.d.view.visible=u.sh.visible=true;u.d.view.alpha=1;u.x=u.side*900;u.tx=u.side*265;setTimeout(()=>u.d&&u.d.hop(),350)};
const leave=u=>{u.tx=u.side*1000};
function frame(dt){if(!B)return;B.T+=dt;const[W,H]=World.size,s=Math.min(W/1000,H/760,1.5);arena.position.set(W/2,H*(H<481?.68:.6));arena.scale.set(s);bg.scale.set(1.2,.86);bg.y=70;
 B.cl.forEach((c,i)=>{c.scale.set(420/c.texture.width);c.position.set(((i*560+B.T*12)%1900)-950,-330+i%2*90)});
 for(const u of[...B.me,...B.foe]){if(!u.d||!u.d.view.visible)continue;u.x+=(u.tx-u.x)*Math.min(1,dt*7);u.dx*=Math.exp(-dt*6);u.shake*=Math.exp(-dt*6);const y=40;u.d.view.position.set(u.x+u.dx+Math.sin(B.T*50)*u.shake,y);u.sh.position.set(u.x+u.dx,y);u.d.asleep+=((u.hp<=0?1:0)-u.d.asleep)*Math.min(1,dt*4);u.d.update(dt);u.sh.alpha=1-u.d.air*.5;if(u.shield&&Math.random()<dt*14){const a=Math.random()*6.28;World.spark(u.x+Math.cos(a)*130,y-120+Math.sin(a)*130,0,-20,.6,22,0x9be0ff,0,B.fx)}}}
const shout=t=>{B.msg=t;const e=$('.shout');if(e)e.textContent=t};
const chips=k=>`<div class="els">${D(k).el.map(e=>`<span class="el" style="background:${el(e).color}">${Art.icon(el(e).icon)}${el(e).name}</span>`).join('')}</div>`;
const hp=u=>{const p=u.hp/u.max;return`<div class="meter hp ${p<.25?'low':p<.55?'mid':''}"><i style="width:${p*100}%"></i><span>${UI.n(u.hp)} / ${UI.n(u.max)}</span></div>`};
function draw(){if(!B)return;const a=B.me[B.a],b=B.foe[B.b],side=(u,c,t)=>`<div class="side ${c}"><h3><span>${D(u.kind).name}</span><span>Level ${u.lvl}</span></h3><div class="line">${UI.stars(u)}${chips(u.kind)}</div>${hp(u)}<div class="team">${t.map(x=>`<i class="${x.hp>0?'':'out'}"></i>`).join('')}</div></div>`;
 const mv=D(a.kind).moves.map((m,i)=>{const v=Core.D.moves[m],k=Core.mult(v.el,b.kind),ok=Core.usable(a,m),left=v.uses?v.uses-(a.used[m]||0):0;
  const say=v.heal?`Heals ${UI.n(Math.round(a.max*v.heal))}. ${left} left`:v.shield?`Halves the next hit. ${left} left`:`${k>1.2?'▲ Strong':k<.9?'▼ Weak':'Normal'}, ${v.hit==100?'never misses':v.hit+'% to hit'}, power ${UI.n(Math.round(a.atk*v.power))}`;
  return`<button id="mv${i}" class="${ok?'':'off'}" style="background:linear-gradient(${v.el?el(v.el).color:'#a08a78'},${v.el?el(v.el).dark:'#6b5747'})" data-act="move:${m}">${v.el?Art.icon(el(v.el).icon):''} ${v.name}<small>${say}</small></button>`}).join('');
 $('#fight').innerHTML=side(a,'a',B.me)+side(b,'b',B.foe)+`<div class="shout">${B.msg}</div>`+(B.busy?'':`<div class="bench">${B.me.map((u,i)=>i==B.a?'':`<button class="${u.hp>0?'':'off'}" data-act="swap:${i}" aria-label="Swap to ${D(u.kind).name}"><img src="${Art.pic(u.kind,Core.stage(u))}" alt=""><s><i style="width:${u.hp/u.max*100}%"></i></s></button>`).join('')}</div><button class="btn red small quit" data-act="flee">Give up</button><div class="moves">${mv}</div>`)}
async function attack(a,b,m){const v=Core.D.moves[m],col=v.el?hex(el(v.el).color):0xffffff,r=Core.strike(a,b,m),dir=-a.side;shout(`${D(a.kind).name}: ${v.name}`);await sleep(420);
 if(r.heal!==undefined||r.shield){a.d.hop();World.burst(a.x,-110,26,[col,0xffffff],.8,B.fx);Snd.play('heal');num(a,r.heal!==undefined?'+'+UI.n(r.heal):'Shield up','#b6ff8a');await sleep(750);draw();return}
 a.dx=dir*170;a.d.flap();Snd.play('puff');
 const x0=a.x+dir*110;for(let i=0;i<20;i++)setTimeout(()=>B&&World.spark(x0,-150+World.rnd(-20,20),dir*World.rnd(620,800),World.rnd(-60,90),.5,World.rnd(24,54),i%3?col:0xfff2b0,0,B.fx),i*11);
 await sleep(430);if(!B)return;
 if(r.miss){b.d.hop();num(b,'Missed!','#ffffff');await sleep(750);return}
 b.shake=r.k>1.2?26:14;b.dx=dir*40;World.burst(b.x,-120,r.k>1.2?44:22,[col,0xfff2b0,0xffffff],r.k>1.2?1.5:1,B.fx);Snd.play(r.k>1.2?'big':'hit');num(b,'-'+UI.n(r.dmg),r.k>1.2?'#ffe14d':'#ffffff',r.k>1.2?1.4:1);
 shout(r.blocked?'Blocked half of it!':r.k>1.2?'Super strong!':r.k<.9?'Not very strong':'');draw();await sleep(820)}
function num(u,text,fill,k=1){const t=new PIXI.Text({text,style:{fontFamily:'Baloo 2, Trebuchet MS, sans-serif',fontSize:58*k,fontWeight:'800',fill,stroke:{color:'#54250f',width:11}}});t.anchor.set(.5);t.position.set(u.x,-250);B.fx.addChild(t);const t0=performance.now();const f=()=>{const q=(performance.now()-t0)/1000;if(q>1||t.destroyed)return t.destroyed||t.destroy();t.y=-250-q*70;t.alpha=Math.min(1,(1-q)*2.5);requestAnimationFrame(f)};f()}
async function foeTurn(){const a=B.me[B.a],b=B.foe[B.b];await attack(b,a,Core.foeMove(b,a));if(!B)return;if(a.hp<=0){shout(D(a.kind).name+' needs a nap');await sleep(1000);const n=B.me.findIndex(u=>u.hp>0);if(n<0)return end(false);leave(a);B.a=n;enter(B.me[n]);await sleep(500)}}
async function move(m){if(!B||B.busy)return;const a=B.me[B.a],b=B.foe[B.b];if(!Core.usable(a,m)){UI.toast('Already used up');return}B.busy=true;draw();await attack(a,b,m);if(!B)return;
 if(b.hp<=0){shout(D(b.kind).name+' needs a nap');await sleep(1000);const n=B.foe.findIndex(u=>u.hp>0);if(n<0)return end(true);leave(b);B.b=n;enter(B.foe[n]);await sleep(700)}else await foeTurn();
 if(!B||B.over)return;shout('');B.busy=false;draw()}
async function swap(i){if(!B||B.busy||B.me[i].hp<=0)return;B.busy=true;leave(B.me[B.a]);B.a=+i;enter(B.me[i]);draw();await sleep(700);await foeTurn();if(!B||B.over)return;shout('');B.busy=false;draw()}
async function end(win){B.over=true;const{l,f}=B;B[win?'me':'foe'].forEach(u=>u.hp>0&&u.d.hop());Snd.play(win?'win':'lose');shout(win?'You win!':'Good try!');await sleep(1200);const p=win?Core.won(l,f):null;close();UI.afterBattle(win,p,l,f)}
function close(){if(!B)return;World.hooks.frame=null;for(const u of[...B.me,...B.foe])u.d.destroy();B.fx.children.slice().forEach(c=>c.visible=false);B.fx.removeChildren();arena.destroy();B=null;$('#fight').hidden=true;$('#fight').innerHTML='';$('#hud').hidden=false;World.pause(false);UI.refresh()}
return{start,move,swap,close,get on(){return!!B},get state(){return B}}})();
