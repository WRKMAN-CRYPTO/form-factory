// Screen-space manipulation of FORM spatial instances. CSS pixels, independent of DPR.
import {point,sizeOf} from './spatial-composition.js?v=017';
export const VERSION='handles-001';
const axes=['x','y','z'], basis=i=>axes.map((_,j)=>+(i===j));
const add=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]);
const sub=(a,b)=>add(a,b,-1), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const length=a=>Math.hypot(...a), unit=a=>a.map(x=>x/length(a));
const valid=p=>p&&p.length===2&&p.every(Number.isFinite);
const distance=(a,b)=>length(sub(a,b));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const colors={x:'#ff7177',y:'#83e78e',z:'#79baff',all:'#f9df9a'};

// project returns CSS pixels, or null for a point behind the camera.
export function layout(o,mode,project,width,height){
 const origin=[o.x,o.y,o.z],center=project(origin);
 if(!valid(center)||center[0]<0||center[0]>width||center[1]<0||center[1]>height)return [];
 const dirs=axes.map((_,i)=>mode==='scale'?sub(point({...o,size:[1,1,1]},basis(i)),origin):basis(i));
 const samples=dirs.map(v=>{const p=project(add(origin,v,.01));return valid(p)?sub(p,center).map(x=>x*100):[0,0]});
 const pixels=Math.max(...samples.map(length));if(pixels<.001)return [];
 const handles=[];
 if(mode==='rotate'){
  for(let i=0;i<3;i++){
   const r=(54+14*i)/pixels,a=basis((i+1)%3),b=basis((i+2)%3),pts=[];
   for(let j=0;j<=72;j++){const theta=2*Math.PI*j/72;pts.push(project(add(add(origin,a,r*Math.cos(theta)),b,r*Math.sin(theta))))}
   // Every segment is an increasing positive world-axis rotation.
   const segments=[];for(let j=0;j<72;j++){const p=pts[j],q=pts[j+1];if(valid(p)&&valid(q)&&distance(p,q)>.08)segments.push({p,q,tangent:unit(sub(q,p)),perPixel:5/distance(p,q)})}
   if(segments.length)handles.push({axis:axes[i],mode,segments,color:colors[axes[i]]});
  }
  // Distinct labelled grip on each ring, even when two rings overlap edge-on.
  const used=[];
  for(const h of handles){const choices=h.segments.filter(s=>distance(s.p,center)>25&&s.p[0]>12&&s.p[0]<width-12&&s.p[1]>12&&s.p[1]<height-12);
   const score=s=>Math.min(distance(s.p,center),...used.map(p=>distance(s.p,p)))+Math.min(8,distance(s.p,s.q));
   const best=choices.sort((a,b)=>score(b)-score(a))[0];if(best){h.grip=best.p;h.gripSegment=best;used.push(best.p)}}
 }else{
  const used=[];
  for(let i=0;i<3;i++){
   const raw=samples[i],strength=length(raw),depth=strength<pixels*.06;
   let direction=depth?[0,-1]:unit(raw);
   // A camera-aligned axis has no observable screen projection. Give it a labelled depth grip.
   if(depth){const candidates=Array.from({length:8},(_,j)=>[Math.cos(j*Math.PI/4),Math.sin(j*Math.PI/4)]);
    const others=samples.filter(v=>length(v)>pixels*.06).map(unit);
    const score=v=>Math.min(...others.map(u=>distance(v,u)),...used.map(u=>distance(v,u)));
    direction=candidates.sort((a,b)=>score(b)-score(a))[0]}
   let end=add(center,direction,78);
   // Separate nearly collinear projected grips without changing the drag direction.
   for(let k=0;k<used.length;k++)if(distance(end,add(center,used[k],78))<30)end=add(center,direction,112);
   used.push(direction);
   // Invert the renderer's perspective projection along the axis when both samples are visible.
   // Orthographic cameras yield curvature=0; depth grips use a stable synthetic screen direction.
   const minus=project(add(origin,dirs[i],-.01)),a=strength,b=valid(minus)?-dot(sub(minus,center),direction)*100:0;
   const curvature=!depth&&a>0&&b>0?(b-a)/(.01*(a+b)):0;
   const rate=!depth&&b>0?2*a*b/(a+b):depth?pixels:strength;
   handles.push({axis:axes[i],mode,center,end,depth,color:colors[axes[i]],tangent:direction,perPixel:1/rate,curvature});
  }
  if(mode==='scale')handles.push({axis:'all',mode,center,end:center,color:colors.all,tangent:[1/Math.sqrt(2),-1/Math.sqrt(2)],perPixel:1/78});
 }
 return handles;
}

function segmentDistance(p,a,b){const v=sub(b,a),d=dot(v,v);return distance(p,add(a,v,d?clamp(dot(sub(p,a),v)/d,0,1):0))}
export function hit(handles,p){
 // Prefer labelled grips to lines and rings; use a 44 CSS-pixel target.
 let best=null,dist=22;
 for(const h of handles){const grip=h.grip||h.end;if(!grip)continue;const d=distance(p,grip);if(d<dist){dist=d;best=h.gripSegment?{...h,...h.gripSegment}:h}}
 if(best)return best;
 dist=15;
 for(const h of handles){
  if(h.segments){for(const s of h.segments){const d=segmentDistance(p,s.p,s.q);if(d<dist){dist=d;best={...h,...s}}}}
  else if(h.axis!=='all'&&distance(p,h.center)>25){const d=segmentDistance(p,h.center,h.end);if(d<dist){dist=d;best=h}}
 }
 return best;
}

export function begin(pointerId,handle,position,object,fine){
 return {pointerId,handle,position:[...position],object,fine};
}
export function delta(d,p){
 const {handle:h,object:o}=d,along=dot(sub(p,d.position),h.tangent)*(d.fine ? .2 : 1);
 if(h.mode==='translate')return along*h.perPixel/Math.max(.1,1-(h.curvature||0)*along*h.perPixel);
 if(h.mode==='rotate')return along*h.perPixel;
 // Exponential scaling is symmetric, always positive, and clamps to the shared limits.
 const sizes=sizeOf(o).filter((_,i)=>h.axis==='all'||axes[i]===h.axis);
 const lo=Math.max(...sizes.map(v=>.001/v)),hi=Math.min(...sizes.map(v=>1000/v));
 if(lo>=hi*(1-1e-12))return 1;
 return clamp(Math.exp(clamp(along/78,-50,50)),lo*(1+1e-12),Math.max(lo*(1+1e-12),hi*(1-1e-12)));
}
export function paint(ctx,handles,activeAxis){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 12px system-ui';
 for(const h of handles){
  ctx.strokeStyle=h.color;ctx.fillStyle=h.color;ctx.lineWidth=activeAxis===h.axis?5:3;
  if(h.segments){ctx.beginPath();for(const s of h.segments){ctx.moveTo(...s.p);ctx.lineTo(...s.q)}ctx.stroke()}
  else if(h.axis!=='all'){
   ctx.beginPath();ctx.moveTo(...h.center);ctx.lineTo(...h.end);ctx.stroke();
   if(h.mode==='translate'){const t=h.tangent,n=[-t[1],t[0]],tip=add(h.end,t,-13),back=add(tip,t,-17);ctx.beginPath();ctx.moveTo(...tip);ctx.lineTo(...add(back,n,8));ctx.lineTo(...add(back,n,-8));ctx.closePath();ctx.fill()}
  }
  const p=h.grip||h.end;if(!p)continue;
  ctx.strokeStyle=h.color;ctx.fillStyle='#17282e';ctx.lineWidth=2;ctx.beginPath();
  if(h.mode==='scale')ctx.rect(p[0]-12,p[1]-12,24,24);else ctx.arc(...p,12,0,Math.PI*2);
  ctx.fill();ctx.stroke();ctx.fillStyle=h.color;ctx.fillText(h.axis==='all'?'XYZ':h.axis.toUpperCase()+(h.depth?'·':''),...p);
 }
 ctx.restore();
}
