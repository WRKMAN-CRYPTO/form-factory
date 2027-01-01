// Rigid rectangular aperture pairs. Reject skew and unequal sizes explicitly.
export const VERSION='passage-001';
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>Math.hypot(...a);
export function frame(c){
 if(!Array.isArray(c)||c.length!==4||!c.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))throw Error('Invalid corners');
 const u=sub(c[1],c[0]),v=sub(c[3],c[0]),w=norm(u),h=norm(v);
 if(w<1e-6||h<1e-6||Math.abs(dot(u,v)/(w*h))>1e-6||norm(sub(c[2],add(c[0],add(u,v))))>1e-6)throw Error('Rectangular aperture required');
 const x=mul(u,1/w),y=mul(v,1/h);
 return {origin:mul(add(c[0],c[2]),.5),x,y,z:cross(x,y),w,h};
}
export function pair(a,b){
 if(Math.abs(a.w-b.w)>1e-6||Math.abs(a.h-b.h)>1e-6)throw Error('Equal aperture sizes required');
 const local=p=>[dot(p,a.x),dot(p,a.y),dot(p,a.z)];
 const vector=p=>{const [x,y,z]=local(p);return add(add(mul(b.x,-x),mul(b.y,y)),mul(b.z,-z))};
 const point=p=>add(b.origin,vector(sub(p,a.origin)));
 function crossing(from,to,r=0){
 if(!Number.isFinite(r)||r<0)throw Error('Invalid radius');
 const p=local(sub(from,a.origin)),q=local(sub(to,a.origin));
 if(p[2]<=0||q[2]>0)return null;
 const t=p[2]/(p[2]-q[2]),hit=add(p,mul(sub(q,p),t));
 if(Math.abs(hit[0])+r>a.w/2||Math.abs(hit[1])+r>a.h/2)return null;
 return {t,position:point(to),intersection:point(add(from,mul(sub(to,from),t)))};
 }
 return {point,vector,crossing};
}
// Off-axis pinhole projection for a camera looking through the exit from behind.
export function frustum(exit,eye,near=.05,far=100){
 const d=sub(eye,exit.origin),distance=-dot(d,exit.z);
 if(!(distance>near&&near>0&&far>near))throw Error('Eye must be behind exit and beyond near distance');
 const x=dot(d,exit.x),y=dot(d,exit.y),k=near/distance;
 return {left:(-exit.w/2-x)*k,right:(exit.w/2-x)*k,bottom:(-exit.h/2-y)*k,top:(exit.h/2-y)*k,near,far,eye,rightAxis:exit.x,up:exit.y,forward:exit.z,clipPlane:{normal:exit.z,origin:exit.origin}};
}
