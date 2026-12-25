// A painted dragon brought to life: each picture layer sits on a fine grid whose
// points move every frame, so the painting bends like a puppet.
const step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const spin=(p,ox,oy,a)=>{const s=Math.sin(a),c=Math.cos(a),x=p[0]-ox,y=p[1]-oy;p[0]=ox+x*c-y*s;p[1]=oy+x*s+y*c};
class Dragon{
 // tall = how many world units high the dragon should stand
 constructor(rig,tex,tall){
  this.s=rig;this.k=tall/rig.tall;this.view=new PIXI.Container();this.parts=[];
  this.t=Math.random()*9;this.flapT=Math.random()*7;this.hopT=9;this.blinkAt=Math.random()*3;this.wob=0;this.lunge=0;this.air=0;this.face=1;this.asleep=0;
  for(const n of Object.keys(rig.layers).sort((a,b)=>a.startsWith('lid')-b.startsWith('lid'))){
   const [x0,y0,x1,y1]=rig.layers[n],lid=n.startsWith('lid'),g=lid?4:n=='body'?17:10;
   const m=new PIXI.MeshPlane({texture:tex[n],verticesX:g,verticesY:g});m.autoUpdate=false;
   const buf=m.geometry.getBuffer('aPosition'),rest=new Float32Array(g*g*2);
   for(let j=0,k=0;j<g;j++)for(let i=0;i<g;i++){rest[k++]=x0+(x1-x0)*i/(g-1);rest[k++]=y0+(y1-y0)*j/(g-1)}
   const W=rig.wings?.[n],w=W&&new Float32Array(g*g*2);
   if(W)for(let k=0;k<rest.length;k+=2){const d=Math.hypot(rest[k]-W.at[0],rest[k+1]-W.at[1]);w[k]=step(W.reach*.12,W.reach*.8,d);w[k+1]=d/W.reach}
   if(lid)m.visible=false;this.view.addChild(m);this.parts.push({n,m,buf,rest,lid,W,w})}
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
  this.air=air;this.view.scale.set(this.face*k0*(1-sq*.8),k0*(1+sq-this.asleep*.07));this.view.pivot.y=s.ground[1]+air*s.tall*.1;
  const fT=this.flapT,big=fT<1.5?Math.sin(fT/1.5*Math.PI):0,p=[0,0],flap=s.flap||0;
  for(const q of this.parts){if(q.lid){q.m.visible=shut;if(!shut)continue}
   const o=q.buf.data,Q=q.rest,W=q.W;
   for(let k=0;k<Q.length;k+=2){p[0]=Q[k];p[1]=Q[k+1];
    if(W&&q.w[k]){const lag=q.w[k+1],a=q.w[k]*(flap*.3*Math.sin(t*2.1-.8-lag*.7)+big*flap*1.9*Math.sin(fT*13-lag)-this.asleep*.25);
     spin(p,...W.at,a*W.dir);p[0]=W.at[0]+(p[0]-W.at[0])*(1-Math.abs(a)*.35)}
    this.bend(p);o[k]=p[0];o[k+1]=p[1]}
   q.buf.update()}}
 destroy(){this.view.destroy({children:true})}
}
