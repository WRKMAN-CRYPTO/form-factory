// Rift 018: pure player crossing rules; never mutates cargo or world saves.
export const VERSION='threshold-001';
export function detect(from,to,entries,armed=true){
 if(!armed)return null;
 for(const e of entries){
  if(e.type!=='two-way'||!e.exit||e.w!==from.w)continue;
  // A crossing is the front-to-back sweep of the thin opening plane.
  // Both endpoints use the room's negative-Z as the facing direction.
  const p=from.z-e.z,n=to.z-e.z;
  if(p<.06||n>-.06||n>=p)continue;
  if(Math.abs(from.x-e.x)>e.width/2-.08||Math.abs(to.x-e.x)>e.width/2-.08)continue;
  return e;
 }
 return null;
}
export function landing(e,position,valid){
 if(e?.type!=='two-way'||!e.exit) return null;
 const {x,z}=e.exit;
 const candidates=[.72,.48,.98,1.22,-.48,-.72,-.98];
 for(const d of candidates){const p={x,z:z+d};if(valid(p.x,p.z))return p;}
 // A cavern entrance may be distant from the ordinary courtyard.
 // Never teleport to an arbitrary location or through a wall.
 return null;
}
export function approachPoint(e,valid){
 if(!e||e.type!=='two-way')return null;
 for(const d of [.72,.48,.98,1.22]){if(valid(e.x,e.z+d))return {x:e.x,z:e.z+d}}
 return null;
}
