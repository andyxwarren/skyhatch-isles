// A painted dragon brought to life: each picture layer sits on a fine grid whose
// points move every frame, so the painting bends like a puppet.
const step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const spin=(p,ox,oy,a)=>{const s=Math.sin(a),c=Math.cos(a),x=p[0]-ox,y=p[1]-oy;p[0]=ox+x*c-y*s;p[1]=oy+x*s+y*c};
// Is a point well inside this outline? 0 at the edge, 1 once it is `soft` or more inside.
const inside=(P,x,y,soft)=>{let hit=false,d=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,e]=P[j];
 if(b>y!=e>y&&x<(c-a)*(y-b)/(e-b)+a)hit=!hit;const u=Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2)));d=Math.min(d,Math.hypot(a+u*(c-a)-x,b+u*(e-b)-y))}return hit?step(0,soft,d):0};
// A dragon with `chains` has a backbone: lines of bones running out from one still point (up the neck, along the
// tail). Each point of the painting follows the bones nearest to it, and `flex` areas (fins, whiskers) wave as well.
// `legs` is how far up from the ground the feet and legs keep still; chain 1, the tail, is free to swing down there.
class Spine{
 constructor(rig){this.s=rig;this.bones=[];rig.chains.forEach((c,n)=>{for(let i=1;i<c.length;i++)this.bones.push({n,i,of:c.length-1,a:c[i-1],b:c[i],c:1,s:0,x:0,y:0})})}
 // the four nearest bones to a point, and how much each one matters
 grip(x,y){return this.bones.map((o,i)=>{const[a,b]=o.a,[c,e]=o.b,u=Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(e-b))/((c-a)**2+(e-b)**2))),X=a+u*(c-a),Y=b+u*(e-b);return{i,X,Y,w:1/(((x-X)**2+(y-Y)**2+300)**2)}}).sort((p,q)=>q.w-p.w).slice(0,4).map((g,_,l)=>({...g,w:g.w/l.reduce((t,o)=>t+o.w,0)}))}
 pose(t,asleep,perk){let q;for(const o of this.bones){if(o.i==1)q={r:0,x:0,y:0,c:1,s:0};
   let a=this.s.wave[o.n]*(.35+.65*o.i/o.of)*Math.sin(t*1.6-o.i*.85-o.n*1.3);
   if(!o.n&&o.of>2){a-=asleep*.05;a+=perk*.03;if(o.i==o.of)a-=q.r*.75}               // the head stays nearly level
   // turn about this bone's start, on top of what the bones before it did
   const[x,y]=o.a,X=q.x+x*q.c-y*q.s,Y=q.y+x*q.s+y*q.c;q.r+=a;q.c=Math.cos(q.r);q.s=Math.sin(q.r);q.x=X-(x*q.c-y*q.s);q.y=Y-(x*q.s+y*q.c);
   o.c=q.c;o.s=q.s;o.x=q.x;o.y=q.y}}
 move(p,grip,puff){let X=0,Y=0,mx=0,my=0;for(const g of grip){mx+=g.X*g.w;my+=g.Y*g.w}const x=p[0]+(p[0]-mx)*puff,y=p[1]+(p[1]-my)*puff;
  for(const g of grip){const o=this.bones[g.i];X+=g.w*(o.x+x*o.c-y*o.s);Y+=g.w*(o.y+x*o.s+y*o.c)}p[0]=X;p[1]=Y}
}
class Dragon{
 // tall = how many world units high the dragon should stand
 constructor(rig,tex,tall){
  this.s=rig;this.k=tall/rig.tall;this.view=new PIXI.Container();this.parts=[];this.spine=rig.chains&&new Spine(rig);
  this.t=Math.random()*9;this.flapT=Math.random()*7;this.hopT=9;this.blinkAt=Math.random()*3;this.wob=0;this.lunge=0;this.air=0;this.face=1;this.asleep=0;
  for(const n of Object.keys(rig.layers).sort((a,b)=>a.startsWith('lid')-b.startsWith('lid'))){
   const [x0,y0,x1,y1]=rig.layers[n],lid=n.startsWith('lid'),g=lid?4:n=='body'?this.spine?24:17:10;
   const m=new PIXI.MeshPlane({texture:tex[n],verticesX:g,verticesY:g});m.autoUpdate=false;
   const buf=m.geometry.getBuffer('aPosition'),rest=new Float32Array(g*g*2);
   for(let j=0,k=0;j<g;j++)for(let i=0;i<g;i++){rest[k++]=x0+(x1-x0)*i/(g-1);rest[k++]=y0+(y1-y0)*j/(g-1)}
   const W=rig.wings?.[n],w=W&&new Float32Array(g*g*2);
   if(W)for(let k=0;k<rest.length;k+=2){const d=Math.hypot(rest[k]-W.at[0],rest[k+1]-W.at[1]);w[k]=step(W.reach*.12,W.reach*.8,d);w[k+1]=d/W.reach}
   if(lid)m.visible=false;this.view.addChild(m);const grip=[],flex=[],stay=[];
   if(this.spine)for(let k=0;k<rest.length;k+=2){const x=rest[k],y=rest[k+1];grip.push(W?grip[0]||this.spine.grip(...W.at):this.spine.grip(x,y));
    flex.push(W||lid?[]:rig.flex.map(z=>({z,w:inside(z.poly,x,y,z.r*.2)*step(z.r*.1,z.r,Math.hypot(x-z.at[0],y-z.at[1]))})).filter(f=>f.w));
    stay.push(rig.legs?1-(1-step(0,rig.legs,rig.ground[1]-y))*(1-Math.min(1,grip[k/2].reduce((s,g)=>s+(this.spine.bones[g.i].n==1?g.w:0),0))):1)}
   this.parts.push({n,m,buf,rest,lid,W,w,grip,flex,stay})}
  this.view.pivot.set(...rig.ground);this.update(0,true)}
 flap(){this.flapT=0} hop(){this.hopT=0;this.flapT=0}
 bend(p){const s=this.s,t=this.t,g=s.ground[1];
  if(!s.head){spin(p,s.ground[0],g,this.wob*Math.sin(t*22)*.13+Math.sin(t*1.3)*.012);return}
  const b=this.sb,[cx,cy,r]=s.belly,x=p[0],y=p[1],d=Math.exp(-((x-cx)**2+(y-cy)**2)/(r*r));
  p[0]+=(x-cx)*d*.028*b;p[1]=g+(y-g)*(1+.009*b);
  const T=s.tail;let w=step(T.from,T.to,x);
  if(w){spin(p,...T.at,w*T.swing*Math.sin(t*1.7-w*1.1));
   if(T.flame){const f=step(T.flame[1],T.flame[1]-220,y)*step(T.flame[0]-20,T.flame[0]+20,x);if(f){p[0]+=f*13*Math.sin(t*9+y*.03);p[1]+=f*9*Math.sin(t*11+x*.04)}}}
  const H=s.head,M=H.maxX||9e9;w=step(H.from,H.to,y)*(1-step(M-15,M+15,x));
  if(w){spin(p,...H.at,w*this.sh-this.asleep*w*.16);p[1]+=w*(4*Math.sin(t*2.1-.6)+this.asleep*20)}}
 update(dt,force){const s=this.s,k0=this.k;this.t+=dt;this.flapT+=dt;this.hopT+=dt;this.wob*=Math.exp(-dt*2.2);
  if(s.wings&&this.flapT>7+this.k*3&&!this.asleep)this.flapT=0;
  const t=this.t;this.sb=Math.sin(t*2.1);if(s.head)this.sh=s.head.sway*(Math.sin(t*1.05)+.5*Math.sin(t*2.1+.9));
  this.blinkAt-=dt;if(this.blinkAt<-.13)this.blinkAt=Math.random()<.2?.12:2+Math.random()*3;
  const shut=this.blinkAt<0||this.asleep>.5,h=this.hopT,air=h>.14&&h<.72?Math.sin((h-.14)/.58*Math.PI):0;
  const sq=h<.14?-.1*Math.sin(h/.14*Math.PI):h>.72&&h<1.1?-.09*Math.sin((h-.72)/.38*Math.PI)*(1.1-h)/.38:air*.03;
  this.air=air;if(this.spine)this.spine.pose(this.t,this.asleep,this.flapT<1.5?Math.sin(this.flapT/1.5*Math.PI):0);this.view.scale.set(this.face*k0*(1-sq*.8),k0*(1+sq-this.asleep*.07));this.view.pivot.y=s.ground[1]+air*s.tall*.1+(s.float||0)*(1+Math.sin(this.t*1.25))*(1-this.asleep);
  const fT=this.flapT,big=fT<1.5?Math.sin(fT/1.5*Math.PI):0,p=[0,0],flap=s.flap||0;
  for(const q of this.parts){if(q.lid){q.m.visible=shut;if(!shut)continue}
   const o=q.buf.data,Q=q.rest,W=q.W;
   for(let k=0;k<Q.length;k+=2){p[0]=Q[k];p[1]=Q[k+1];
    if(W&&q.w[k]){const lag=q.w[k+1],a=q.w[k]*(flap*.3*Math.sin(t*2.1-.8-lag*.7)+big*flap*1.9*Math.sin(fT*13-lag)-this.asleep*.25);
     spin(p,...W.at,a*W.dir);p[0]=W.at[0]+(p[0]-W.at[0])*(1-Math.abs(a)*.35)}
    if(this.spine){for(const{z,w}of q.flex[k/2])spin(p,...z.at,w*z.amp*(1+big*(z.sp>4?1.2:.5))*Math.sin(t*z.sp*(this.asleep>.5?.4:1)+z.ph));
     this.spine.move(p,q.grip[k/2],s.puff*this.sb);const f=q.stay[k/2];if(f<1){p[0]=Q[k]+(p[0]-Q[k])*f;p[1]=Q[k+1]+(p[1]-Q[k+1])*f}spin(p,s.ground[0],s.ground[1],this.wob*Math.sin(t*22)*.13)}
    else this.bend(p);o[k]=p[0];o[k+1]=p[1]}
   q.buf.update()}}
 destroy(){this.view.destroy({children:true})}
}
