// All the rules of the game, with no drawing. Numbers live in the data folder.
const Core=(()=>{
let D,s=null,emit=()=>{};
const now=()=>Date.now()+Core.skew;
const no=msg=>({ok:false,msg}),yes=x=>({ok:true,...x});
const R=()=>D.rules,it=t=>D.items[t],dk=k=>D.dragons[k];
let rng=Math.random;

function wildItems(isl,list){return list.map(([t,x,y])=>({id:s.next++,t,isl,x,y}))}
function fresh(avatar){const S=R().start;s={v:1,avatar,next:1,lvl:1,xp:0,gold:S.gold,food:S.food,gems:S.gems,items:[],dragons:[],eggs:[],slots:2,isl:[0],
  found:{},tried:{},tips:{},stats:{},goals:{},awards:{},book:{},wins:{},trophies:0,daily:{day:'',n:0}};
 for(const[t,x,y]of S.items)s.items.push({id:s.next++,t,isl:0,x,y,lv:0,gold:0,at:now()});
 s.items.push(...wildItems(0,S.wild));s.eggs.push({id:s.next++,kind:'fire',done:now()});return s}

const need=l=>Math.round(5*Math.pow(l,1.75))*10;
function xp(n){s.xp+=n;while(s.xp>=need(s.lvl)){s.xp-=need(s.lvl);s.lvl++;s.gems+=3;s.gold+=100*s.lvl;emit('level',{lvl:s.lvl,gold:100*s.lvl,gems:3,opens:opens(s.lvl)})}}
function opens(l){const o=[];for(const t in D.items){const i=it(t);if(i.lvl===l&&i.kind!='obstacle')o.push(i.name)}
 for(const c of R().crops)if(c.lvl===l)o.push(c.name);for(const i of R().islands)if(i.lvl===l)o.push(i.name);
 for(const b of D.battles)if(b.lvl===l)o.push(b.name);return o}
function bump(k,n=1){s.stats[k]=(s.stats[k]||0)+n}
const top=(k,n)=>{s.stats[k]=Math.max(s.stats[k]||0,n)};
function give(g){for(const k in g)s[k]+=g[k]}
function pay(g=0,e=0,f=0){if(s.gold<g)return no('You need more gold');if(s.food<f)return no('You need more food');if(s.gems<e)return no('You need more gems');s.gold-=g;s.gems-=e;s.food-=f;return yes()}

// ---- the grid
const item=id=>s.items.find(i=>i.id===id);
const busy=i=>!!(i.build||i.clear);
const LO=-1,HI=13;   // the building squares run from LO up to HI; the outer ring was added later, so older saves keep their places
function fits(t,isl,x,y,skip){const n=it(t).size;if(!s.isl.includes(isl)||x<LO||y<LO||x+n>HI||y+n>HI)return false;
 return!s.items.some(o=>{if(o.id===skip||o.isl!==isl)return false;const m=it(o.t).size;return x<o.x+m&&o.x<x+n&&y<o.y+m&&o.y<y+n})}
function limit(t){const m=it(t).max;if(!m)return Infinity;let n=0;for(const[l,c]of m)if(s.lvl>=l)n=c;return n}
const owned=t=>s.items.filter(i=>i.t===t).length;
function canBuy(t){const i=it(t);if(s.lvl<i.lvl)return no('Unlocks at level '+i.lvl);if(owned(t)>=limit(t)){const m=(i.max||[]).find(([l])=>l>s.lvl);return no(m?'Next one at level '+m[0]:'You have them all')}return yes()}
function buy(t,isl,x,y){const c=canBuy(t);if(!c.ok)return c;if(!fits(t,isl,x,y))return no('There is no room there');const i=it(t),p=pay(i.price,i.gems);if(!p.ok)return p;
 const o={id:s.next++,t,isl,x,y,lv:0,gold:0,at:now()};s.items.push(o);if(i.build)o.build=now()+i.build*1000;else built(o);return yes({item:o})}
function built(o){delete o.build;settle(o);bump('build:'+o.t);bump('build');xp(it(o.t).xp||0);emit('built',{item:o})}
function move(id,isl,x,y){const o=item(id);if(!fits(o.t,isl,x,y,id))return no('There is no room there');for(const h of s.items)if(it(h.t).kind=='habitat')settle(h);o.isl=isl;o.x=x;o.y=y;return yes()}
// empty homes can go too, as long as one Fire habitat is left for a first egg
const canSell=o=>{const k=it(o.t).kind;return!busy(o)&&(['decor','boost'].includes(k)||k=='habitat'&&!tenants(o).length&&(o.t!='hab-fire'||s.items.some(h=>h!==o&&h.t=='hab-fire'&&!busy(h))))};
function sellItem(id){const o=item(id),d=it(o.t);if(!canSell(o))return no('This one has to stay');s.items=s.items.filter(i=>i!==o);const g=Math.floor(d.price/2)+Math.floor(o.gold||0);s.gold+=g;return yes({gold:g})}
function clear(id){const o=item(id),d=it(o.t);if(o.clear)return no('Already being cleared');const p=pay(d.price);if(!p.ok)return p;o.clear=now()+d.build*1000;return yes()}

// ---- habitats and gold
const cap=o=>R().habitat[o.lv].cap,room=o=>R().habitat[o.lv].room;
const tenants=o=>s.dragons.filter(d=>d.hab===o.id);
const rate=d=>dk(d.kind).rate*(1+R().goldGrowth*(d.lvl-1));
const boosted=o=>s.items.some(b=>it(b.t).kind=='boost'&&!busy(b)&&b.isl===o.isl&&b.x>=o.x-3&&b.x<=o.x+5&&b.y>=o.y-3&&b.y<=o.y+5);
const habRate=o=>tenants(o).reduce((a,d)=>a+rate(d),0)*(boosted(o)?1.25:1);
function settle(o,t=now()){t=Math.max(t,Math.min(o.at,now()));if(it(o.t).kind=='habitat')o.gold=Math.min(cap(o),(o.gold||0)+(o.build&&!o.up?0:habRate(o)*Math.max(0,t-o.at)/60000));o.at=t}
function stored(o){return Math.floor(Math.min(cap(o),(o.gold||0)+habRate(o)*Math.max(0,now()-o.at)/60000))}
const ripe=o=>it(o.t).kind=='habitat'&&!busy(o)&&stored(o)>=Math.min(cap(o)*.05,120);
function collect(id){const o=item(id);settle(o);const g=Math.floor(o.gold);if(g<1)return no('No gold yet');o.gold-=g;s.gold+=g;bump('collect');bump('goldGot',g);xp(1+Math.floor(g/60));return yes({gold:g})}
function upgrade(id){const o=item(id),n=R().habitat[o.lv+1];if(!n)return no('Already the biggest');if(s.lvl<n.lvl)return no('Unlocks at level '+n.lvl);const p=pay(n.price);if(!p.ok)return p;settle(o);o.build=now()+n.build*1000;o.up=1;return yes()}

// ---- dragons
const dragon=id=>s.dragons.find(d=>d.id===id);
const stageN=l=>{let n=0;R().stages.forEach((x,i)=>{if(l>=x.lvl)n=i});return n};
const stage=d=>R().stages[stageN(d.lvl)].id,boost=d=>R().stages[stageN(d.lvl)].boost;
const hp=d=>Math.round(dk(d.kind).hp*(1+R().hpGrowth*(d.lvl-1))*boost(d)),atk=d=>Math.round(dk(d.kind).atk*(1+R().atkGrowth*(d.lvl-1))*boost(d));
const power=d=>Math.round(hp(d)/5+atk(d)),stars=d=>1+R().stars.filter(x=>power(d)>=x).length; // one to five stars
const feedCost=d=>R().feed[d.lvl-1];
function feed(id){const d=dragon(id);if(d.lvl>=R().maxLevel)return no('Fully grown');const p=pay(0,0,feedCost(d));if(!p.ok)return p;bump('feed');const was=stage(d);
 if(++d.fed>=R().feeds){const h=item(d.hab);if(h)settle(h);d.fed=0;d.lvl++;top('top',d.lvl);xp(5+4*d.lvl);const st=stage(d);emit('grew',{d,evolved:st!==was,stage:st})}return yes({})}
const homes=k=>s.items.filter(o=>it(o.t).kind=='habitat'&&dk(k).el.includes(it(o.t).el)&&(!o.build||o.up));
const freeHomes=k=>homes(k).filter(o=>tenants(o).length<room(o));
const value=(k,l=1)=>Math.round((dk(k).price||dk(k).rate*9)*.5*(1+.5*(l-1)));
// why a dragon can't be sold just now, or nothing if it can
const mustStay=id=>s.dragons.length<2?'You need to keep one dragon':s.items.some(i=>i.breed&&(i.breed.a===id||i.breed.b===id))?'This dragon is busy in the cave':'';
function sellDragon(id){const d=dragon(id),why=mustStay(id);if(why)return no(why);const h=item(d.hab);settle(h);s.dragons=s.dragons.filter(x=>x!==d);const g=value(d.kind,d.lvl);s.gold+=g;return yes({gold:g})}
function moveDragon(id,hab){const d=dragon(id),h=item(hab);if(!freeHomes(d.kind).includes(h))return no('No room there');settle(item(d.hab));settle(h);d.hab=hab;return yes()}

// ---- eggs
const eggRoom=()=>s.eggs.length<s.slots;
function buyEgg(k){const d=dk(k);if(!d.price)return no('This one must be bred');const l=it('hab-'+d.el[0]).lvl;if(s.lvl<l)return no('Unlocks at level '+l);if(!eggRoom())return no('The hatchery is full');const p=pay(d.price);if(!p.ok)return p;s.eggs.push({id:s.next++,kind:k,done:now()+d.hatch*1000});return yes()}
function buySlot(){const g=R().hatchSlots[s.slots];if(g===undefined)return no('No more nests');const p=pay(0,g);if(!p.ok)return p;s.slots++;return yes()}
const egg=id=>s.eggs.find(e=>e.id===id);
// never let the only dragon go
const canSellEgg=e=>s.dragons.length>0||s.eggs.length>1||!freeHomes(e.kind).length;
function hatch(id,hab){const e=egg(id);if(now()<e.done)return no('Not ready yet');const k=e.kind;
 if(hab==='sell'){if(!canSellEgg(e))return no('Keep this one. You need a dragon');s.gold+=value(k);find(k);s.eggs=s.eggs.filter(x=>x!==e);bump('hatch');xp(10);return yes({gold:value(k)})}
 const h=hab?item(hab):freeHomes(k)[0];if(!h||!freeHomes(k).includes(h))return no('No room in a matching habitat');settle(h);
 const d={id:s.next++,kind:k,lvl:1,fed:0,hab:h.id};s.dragons.push(d);s.eggs=s.eggs.filter(x=>x!==e);bump('hatch');top('top',1);find(k);xp({common:20,hybrid:45,rare:200}[dk(k).rarity]);return yes({d,h})}
function find(k){if(dk(k).el.length>1)bump('mixed');if(s.found[k])return;s.found[k]=1;s.gems+=1;top('found',Object.keys(s.found).length);if(dk(k).rarity=='rare')bump('rare')}

// ---- breeding
function chances(a,b){const el=new Set([...dk(a.kind).el,...dk(b.kind).el]),lv=Math.min(a.lvl,b.lvl),o=[];let sum=0;
 for(const p of[a,b])if(dk(p.kind).needs)dk(p.kind).needs.forEach(e=>el.add(e));
 for(const k in D.dragons){const d=dk(k);if(!(d.needs||d.el).every(e=>el.has(e)))continue;if(d.minLevel&&lv<d.minLevel)continue;
  let w=R().weights[d.rarity];if(d.rarity=='common'&&el.size>1)w*=.35;if(d.rarity=='rare')w*=1+(lv-4)*.12;o.push({k,w});sum+=w}
 return o.map(x=>({k:x.k,p:x.w/sum})).sort((x,y)=>y.p-x.p)}
// The recipe book. Each mix of elements ever bred is remembered with the best level it was tried at.
// A recipe starts with one element showing; a wrong mix crosses an element out and the right mix shows it all.
const mixOf=(a,b)=>{const e=new Set();for(const p of[a,b])(dk(p.kind).needs||dk(p.kind).el).forEach(x=>e.add(x));return[...e].sort()};
const tries=()=>[...Object.entries(s.tried).map(([k,lv])=>({e:k.split('-'),lv})),...Object.keys(s.found).filter(k=>dk(k).el.length>1).map(k=>({e:dk(k).needs||dk(k).el,lv:99}))];
function recipe(k){const d=dk(k),need=d.needs||d.el,has=(t,l)=>l.every(e=>t.e.includes(e)),T=tries(),hits=T.filter(t=>has(t,need)),hit=hits.length>0,known=new Set([d.clue||need[0]]);let out=[];
 if(s.found[k]||hit||need.length==1)need.forEach(e=>known.add(e));
 else if(need.length==2){out=Object.keys(D.elements).filter(e=>!need.includes(e)&&T.some(t=>has(t,[d.clue,e])));if(out.length==Object.keys(D.elements).length-2)need.forEach(e=>known.add(e))}
 else{const best=T.filter(t=>t.e.includes(d.clue)).sort((a,b)=>b.e.length-a.e.length)[0];if(best)best.e.forEach(e=>known.add(e))}
 return{k,need,known:need.filter(e=>known.has(e)),out,hit,all:known.size>=need.length,level:hit&&d.minLevel&&!hits.some(t=>t.lv>=d.minLevel)?d.minLevel:0,found:!!s.found[k]}}
const mixes=()=>Object.keys(D.dragons).filter(k=>dk(k).rarity!='common');
const triedMix=(a,b)=>{const m=mixOf(a,b);return m.length==1||tries().some(t=>t.e.length==m.length&&m.every(e=>t.e.includes(e)))};
const inCave=id=>s.items.some(i=>i.breed&&(i.breed.a===id||i.breed.b===id));
const breeders=()=>s.dragons.filter(d=>d.lvl>=R().breedLevel&&!inCave(d.id));
function breed(id,a,b){const o=item(id);if(o.breed)return no('The cave is busy');if(a===b)return no('Pick two different dragons');a=dragon(a);b=dragon(b);if(Math.min(a.lvl,b.lvl)<R().breedLevel)return no('Both must be level '+R().breedLevel);
 let r=rng(),k;for(const c of chances(a,b)){k=c.k;if((r-=c.p)<0)break}const look=()=>mixes().filter(k=>!s.found[k]).map(k=>[k,JSON.stringify(recipe(k))]),was=Object.fromEntries(look()),m=mixOf(a,b).join('-');s.tried[m]=Math.max(s.tried[m]||0,a.lvl<b.lvl?a.lvl:b.lvl);
 o.breed={a:a.id,b:b.id,kind:k,done:now()+dk(k).breed*1000,news:look().filter(([k,v])=>v!=was[k]).map(([k])=>k)};bump('breed');xp(15);return yes({kind:k})}
function takeEgg(id){const o=item(id);if(!o.breed||now()<o.breed.done)return no('Not ready yet');if(!eggRoom())return no('The hatchery is full');const k=o.breed.kind;delete o.breed;s.eggs.push({id:s.next++,kind:k,done:now()+dk(k).hatch*1000});return yes({kind:k})}

// ---- farms
function plant(id,c){const o=item(id);c=R().crops.find(x=>x.id===c);if(o.crop)return no('Already growing');if(s.lvl<c.lvl)return no('Unlocks at level '+c.lvl);const p=pay(c.price);if(!p.ok)return p;o.crop={id:c.id,done:now()+c.secs*1000};return yes()}
function harvest(id){const o=item(id);if(!o.crop||now()<o.crop.done)return no('Still growing');const c=R().crops.find(x=>x.id===o.crop.id);delete o.crop;s.food+=c.food;bump('harvest');xp(3+Math.round(c.food/20));return yes({food:c.food})}

function buyFood(id){const m=R().market.find(x=>x.id===id),p=pay(m.gold);if(!p.ok)return p;s.food+=m.food;return yes({food:m.food})}

// ---- skipping a wait
const gemCost=t=>Math.max(1,Math.ceil((t-now())/1000/R().gemSeconds));
function waiting(x){const n=now();for(const k of['build','clear'])if(x[k]>n)return{t:x[k],set:v=>x[k]=v};for(const k of['crop','breed'])if(x[k]&&x[k].done>n)return{t:x[k].done,set:v=>x[k].done=v};if(x.kind&&x.done>n)return{t:x.done,set:v=>x.done=v}}
function skip(x){const w=waiting(x);if(!w)return no('Already done');const p=pay(0,gemCost(w.t));if(!p.ok)return p;w.set(now());run();return yes()}

// ---- islands, goals, daily gift
function openIsland(id){const i=R().islands[id];if(s.isl.includes(id))return no('Already yours');if(s.lvl<i.lvl)return no('Unlocks at level '+i.lvl);const p=pay(i.price);if(!p.ok)return p;s.isl.push(id);s.items.push(...wildItems(id,i.wild));bump('island');xp(150);return yes()}
const stat=k=>s.stats[k]||0;
const goals=()=>D.goals.goals.filter(g=>!s.goals[g.id]).slice(0,3).map(g=>({...g,have:Math.min(g.n,stat(g.type))}));
function claimGoal(id){const g=D.goals.goals.find(x=>x.id===id);if(s.goals[id]||stat(g.type)<g.n)return no('Not finished yet');s.goals[id]=1;give(g.give);xp(20);return yes({give:g.give})}
const awards=()=>D.goals.awards.map(a=>{const l=s.awards[a.id]||0;return{...a,l,have:stat(a.type),goal:a.n[l],prize:a.gems[l]}});
function claimAward(id){const a=awards().find(x=>x.id===id);if(!a.goal||a.have<a.goal)return no('Not finished yet');s.awards[id]=a.l+1;s.gems+=a.prize;return yes({give:{gems:a.prize}})}
const foundN=()=>Object.keys(s.found).length;
function claimBook(n){const b=D.goals.book.find(x=>x.n===n);if(s.book[n]||foundN()<n)return no('Not yet');s.book[n]=1;give(b.give);return yes({give:b.give})}
const today=()=>{const d=new Date(now());return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const dailyReady=()=>s.daily.day!==today();
function claimDaily(){if(!dailyReady())return no('Come back tomorrow');const g=R().daily[s.daily.n%7];give(g);s.daily={day:today(),n:s.daily.n+1};return yes({give:g})}
const ready=()=>goals().filter(g=>g.have>=g.n).length+awards().filter(a=>a.goal&&a.have>=a.goal).length+(dailyReady()?1:0);

// finish anything whose time has come, including while the game was closed
function run(){const n=now();
 if(s.clock&&n<s.clock-6e4){const b=s.clock-n;for(const o of s.items){for(const k of['build','clear','at'])if(o[k])o[k]-=b;for(const k of['crop','breed'])if(o[k])o[k].done-=b}for(const e of s.eggs)e.done-=b} // the device's clock was put back
 s.clock=n;
 if(!s.dragons.length&&!s.eggs.length)s.eggs.push({id:s.next++,kind:'fire',done:n}); // nobody is ever left without a dragon
 for(const o of[...s.items]){
  if(o.build&&n>=o.build){if(o.up){settle(o,o.build);delete o.build;delete o.up;o.lv++;bump('upgrade');xp(40);emit('built',{item:o,up:1})}else{o.at=o.build;built(o)}}
  if(o.clear&&n>=o.clear){s.items=s.items.filter(i=>i!==o);const d=it(o.t);bump('clear');const gem=rng()<.2?1:0;s.gems+=gem;emit('cleared',{item:o,xp:d.xp,gem});xp(d.xp)}}}

// ---- battles
const unit=(kind,lvl,id)=>{const d={kind,lvl};return{kind,lvl,id,max:hp(d),hp:hp(d),atk:atk(d),shield:0,used:{}}};
const mult=(el,kind)=>{if(!el)return 1;let m=1;for(const e of dk(kind).el){if(D.elements[el].strong.includes(e))m*=R().strong;else if(D.elements[el].weak.includes(e))m*=R().weak}return m};
// who has the better of it: 1 if a hits hard and b does not, -1 the other way round, 0 if it is even
const bestHit=(a,b)=>Math.max(...dk(a).moves.filter(m=>D.moves[m].power).map(m=>mult(D.moves[m].el,b)));
const edge=(a,b)=>{const g=bestHit(a,b)>1.2,t=bestHit(b,a)>1.2;return g==t?0:g?1:-1};
const guess=(a,b,m)=>Math.round(a.atk*D.moves[m].power*mult(D.moves[m].el,b.kind)*(1-b.shield));
const why=(e,kind)=>{const E=D.elements;if(!e)return'';for(const x of dk(kind).el){if(E[e].strong.includes(x))return`${E[e].name} beats ${E[x].name}`}for(const x of dk(kind).el)if(E[e].weak.includes(x))return`${E[x].name} is tough against ${E[e].name}`;return''};
const usable=(u,m)=>!D.moves[m].uses||(u.used[m]||0)<D.moves[m].uses;
function strike(a,b,m){const v=D.moves[m];if(v.uses)a.used[m]=(a.used[m]||0)+1;
 if(v.heal){const h=Math.min(a.max-a.hp,Math.round(a.max*v.heal));a.hp+=h;return{heal:h}}
 if(v.shield){a.shield=v.shield;return{shield:1}}
 if(rng()*100>=v.hit)return{miss:1};
 const k=mult(v.el,b.kind);let d=a.atk*v.power*k*(.9+rng()*.2);const blocked=b.shield>0;if(blocked){d*=1-b.shield;b.shield=0}d=Math.max(1,Math.round(d));b.hp=Math.max(0,b.hp-d);return{dmg:d,k,blocked,out:b.hp===0}}
function foeMove(a,b){const ms=dk(a.kind).moves.filter(m=>usable(a,m));const sc=m=>{const v=D.moves[m];if(v.heal)return a.hp<a.max*.4?1.6:0;if(v.shield)return a.shield?0:.7;return v.power*v.hit/100*mult(v.el,b.kind)};
 const o=ms.map(m=>[m,sc(m)]).sort((x,y)=>y[1]-x[1]);return rng()<.62?o[0][0]:o[Math.floor(rng()*Math.min(3,o.length))][0]}
const fightKey=(l,f)=>l+'-'+f;
const fightOpen=(l,f)=>s.lvl>=D.battles[l].lvl&&(f>0?!!s.wins[fightKey(l,f-1)]:l==0||!!s.wins[fightKey(l-1,3)]);
function prize(l,f){const n=l*4+f;const first=!s.wins[fightKey(l,f)],k=first?1:.35;return{first,gold:Math.round((60+45*n+9*n*n)*k),food:Math.round((20+18*n+3*n*n)*k),xp:Math.round((25+12*n)*k),gems:first?(f==3?5:1):0}}
function won(l,f){const p=prize(l,f);s.wins[fightKey(l,f)]=(s.wins[fightKey(l,f)]||0)+1;if(p.first)s.trophies+=f==3?3:1;s.gold+=p.gold;s.food+=p.food;s.gems+=p.gems;bump('win');xp(p.xp);return p}

return{LO,HI,recipe,mixes,mixOf,triedMix,edge,guess,why,buyFood,stageN,power,stars,skew:0,init(d,e){D=d;emit=e||emit},get s(){return s},set s(v){s=v},get D(){return D},rng(f){rng=f},now,fresh,need,run,item,busy,fits,canBuy,limit,owned,buy,move,canSell,canSellEgg,sellItem,clear,cap,room,tenants,rate,habRate,boosted,stored,ripe,collect,upgrade,dragon,stage,hp,atk,feedCost,feed,freeHomes,homes,value,mustStay,sellDragon,moveDragon,eggRoom,buyEgg,buySlot,egg,hatch,chances,breeders,breed,takeEgg,plant,harvest,gemCost,waiting,skip,openIsland,goals,claimGoal,awards,claimAward,foundN,claimBook,dailyReady,claimDaily,ready,unit,mult,usable,strike,foeMove,fightOpen,prize,won,fightKey};
})();
if(typeof module!='undefined')module.exports=Core;
