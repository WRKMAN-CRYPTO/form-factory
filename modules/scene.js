// Scene 001: portable instances and deterministic mesh assembly.
export function assembleScene(items){
 const lines=[],profiles=Object.create(null);let offset=0;
 for(const [i,item] of items.entries()){
 const a=item.geometry.artifact;let count=0,region='default';const prefix='i'+i+'_';const t=item.transform;const c=Math.cos(t.yaw),s=Math.sin(t.yaw);
 if(![t.x,t.y,t.z,t.yaw,t.scale].every(Number.isFinite)||t.scale<=0)throw Error('Invalid transform');
 const assign=()=>{const name=prefix+region;profiles[name]=Object.hasOwn(item.regions||{},region)?item.regions[region]:item.material.profile;lines.push('usemtl '+name)};
 assign();
 for(const line of a.obj.split('\n')){const [op,...p]=line.trim().split(/\s+/);
 if(op==='v'){const [x,y,z]=p.map(Number);lines.push('v '+[t.x+t.scale*(x*c+z*s),t.y+t.scale*y,t.z+t.scale*(-x*s+z*c)].join(' '));count++}
 if(op==='usemtl'){region=p[0];assign()}
 if(op==='f'){if(p.length!==3)throw Error('Scene requires triangles');const ids=p.map(x=>parseInt(x));if(ids.some(x=>!Number.isInteger(x)||x<1||x>count))throw Error('Invalid face');lines.push('f '+ids.map(x=>x+offset).join(' '))}
 }offset+=count;
 }return {artifact:{obj:lines.join('\n')},profiles};
}
