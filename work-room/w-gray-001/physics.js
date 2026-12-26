// Deterministic, fixed-step FORM transport physics. No DOM, no rendering.
// Bodies use rotating box bounds (conservative for irregular meshes), impulse contacts,
// approximate angular response, shared gravity, and rigid portal-frame transforms.
(function(root){'use strict';
const STEP=1/120,DEFAULT=Object.freeze({gravity:9.81,restitution:.34,wallBounce:.42,floorDrag:3.2,angularDrag:5.5,airDrag:.015});
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),scale=(a,n)=>a.map(v=>v*n),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>scale(a,1/(len(a)||1)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function mul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))]}
const conjugate=q=>[-q[0],-q[1],-q[2],q[3]],rotate=(q,v)=>mul(mul(q,[...v,0]),conjugate(q)).slice(0,3);
function axisAngle(a,r){const n=norm(a),s=Math.sin(r/2);return [...scale(n,s),Math.cos(r/2)]}
function extents(b){const p=b.half,q=b.q;return [0,1,2].map(i=>[0,1,2].reduce((s,j)=>s+Math.abs(rotate(q,[j===0?1:0,j===1?1:0,j===2?1:0])[i])*p[j],0))}
function body(id,w,p,half,mass=1){return {id,w,p:[...p],v:[0,0,0],q:[0,0,0,1],omega:[0,0,0],half:[...half],mass,sleep:true,quiet:0,emerging:false}}
function wake(b){b.sleep=false;b.quiet=0}
function launch(b,v,omega){b.v=[...v];b.omega=[...omega];b.emerging=false;wake(b)}
// Source and exit wall frames have the same inward +Z normal. A half-turn around
// +Y flips the source incoming normal to the exit outgoing normal; no speed scaling.
function transfer(b,entry,exit,cross,remaining){const turn=[0,1,0,0],offset=rotate(turn,sub(cross,[entry.x,entry.y,entry.z]));b.w=exit.w;b.p=add([exit.x,exit.y,exit.z+.008],add(offset,rotate(turn,remaining)));b.v=rotate(turn,b.v);b.q=norm(mul(turn,b.q));b.omega=rotate(turn,b.omega);b.emerging=true;wake(b)}
function fit(b,p,center){const e=extents(b);return Math.abs(center[0]-p.x)+e[0]<=p.width/2+.0001&&Math.abs(center[1]-p.y)+e[1]<=p.height/2+.0001}
function bounce(b,i,sign,restitution){if(b.v[i]*sign<0){const impact=Math.abs(b.v[i]);b.v[i]=-b.v[i]*restitution;const j=(i+1)%3,k=(i+2)%3;b.omega[j]+=sign*b.v[k]*.16;b.omega[k]-=sign*b.v[j]*.16;return impact}return 0}
function integrate(b,dt,params,portals,events){
 const prev=[...b.p],drag=Math.exp(-params.airDrag*dt);b.v[1]-=params.gravity*dt;b.v=scale(b.v,drag);const spin=len(b.omega);if(spin>1e-7)b.q=norm(mul(axisAngle(b.omega,spin*dt),b.q));b.p=add(b.p,scale(b.v,dt));
 let ex=extents(b),wall=-2.98;
 // Freestanding planar apertures: crossing is measured at the body's center.
 // Both ends face +Z; the original rigid half-turn is preserved.
 for(const p of portals.filter(p=>p.from===b.w)){
  if(b.v[2]>=0||prev[2]<p.z||b.p[2]>p.z)continue;
  const t=(p.z-prev[2])/(b.p[2]-prev[2]),at=add(prev,scale(sub(b.p,prev),t));
  if(Math.abs(at[0]-p.x)>p.width/2+ex[0]||Math.abs(at[1]-p.y)>p.height/2+ex[1])continue;
  if(p.exit&&fit(b,p,at)){const speed=len(b.v),spin=len(b.omega),from=b.w;transfer(b,p,p.exit,at,sub(b.p,at));events.push({type:'cross',id:b.id,from,to:b.w,portal:p.id,speedIn:speed,speedOut:len(b.v),spinIn:spin,spinOut:len(b.omega)});ex=extents(b)}
  else{b.p[2]=p.z+ex[2]+.01;const speed=bounce(b,2,1,params.wallBounce);if(speed>.8)events.push({type:'impact',id:b.id,kind:'portal',speed})}
  break
 }
 if(b.p[2]-ex[2]<wall){b.p[2]=wall+ex[2];bounce(b,2,1,params.wallBounce)}
 for(const [i,lo,hi] of [[0,-3.77,3.77],[2,-Infinity,2.93]]){if(b.p[i]-ex[i]<lo){b.p[i]=lo+ex[i];bounce(b,i,1,params.wallBounce)}if(b.p[i]+ex[i]>hi){b.p[i]=hi-ex[i];bounce(b,i,-1,params.wallBounce)}}
 if(b.p[1]<ex[1]){b.p[1]=ex[1];let speed=0;if(b.v[1]<0){speed=-b.v[1];b.v[1]=speed>.8?speed*params.restitution:0;if(speed>.8)events.push({type:'impact',id:b.id,kind:'floor',speed})}const f=Math.exp(-params.floorDrag*dt);b.v[0]*=f;b.v[2]*=f;b.omega=scale(b.omega,Math.exp(-params.angularDrag*dt));b.omega[0]+=b.v[2]*.035;b.omega[2]-=b.v[0]*.035}
 else b.omega=scale(b.omega,Math.exp(-params.airDrag*dt));
}
function contact(a,b,params,events){
 const ea=extents(a),eb=extents(b),d=sub(b.p,a.p),over=ea.map((v,i)=>v+eb[i]-Math.abs(d[i]));if(over.some(v=>v<=0))return;
 let i=over.indexOf(Math.min(...over)),n=d[i]>=0?1:-1,ia=1/a.mass,ib=1/b.mass,total=ia+ib;
 a.p[i]-=n*over[i]*ia/total;b.p[i]+=n*over[i]*ib/total;
 const rel=(b.v[i]-a.v[i])*n;if(rel<0){const impulse=-(1+params.restitution)*rel/total;a.v[i]-=n*impulse*ia;b.v[i]+=n*impulse*ib;const j=(i+1)%3,k=(i+2)%3;a.omega[j]-=n*impulse*ia*.16;b.omega[k]+=n*impulse*ib*.16;if(-rel>.65)events.push({type:'impact',id:a.id,other:b.id,kind:'body',speed:-rel})}
 wake(a);wake(b)
}
function step(bodies,held,portals,params=DEFAULT,dt=STEP){const events=[];for(const b of bodies)if(b.id!==held&&!b.sleep)integrate(b,dt,params,portals,events);
 for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){const a=bodies[i],b=bodies[j];if(a.id===held||b.id===held||a.w!==b.w||a.sleep&&b.sleep)continue;contact(a,b,params,events)}
 for(const b of bodies){if(b.id===held||b.sleep)continue;const ex=extents(b);if(b.p[1]<ex[1]){b.p[1]=ex[1];if(b.v[1]<0)b.v[1]=0}const grounded=b.p[1]-ex[1]<.015;if(grounded&&len(b.v)<.075&&len(b.omega)<.12)b.quiet+=dt;else b.quiet=0;if(b.quiet>.32){b.v=[0,0,0];b.omega=[0,0,0];b.sleep=true;b.emerging=false}}
 return events
}
const api={STEP,DEFAULT,body,launch,wake,step,extents,rotate,mul,axisAngle,transfer,fit,len,clamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormPortalPhysics=api
})(globalThis);
