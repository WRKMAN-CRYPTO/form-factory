import {founders,drive} from '../locomotion-breed-001/genome.js?v=003';
export {founders};
export const VERSION='rift-locomotion-001';
export function step(state,velocity,x,z,dt,genome,move){
 drive(velocity,x,z,dt,genome);
 const n=Math.max(1,Math.ceil(Math.hypot(...velocity)*dt/.08)),h=dt/n;
 for(let i=0;i<n;i++){
  const next=move(state,state.x+velocity[0]*h,state.z+velocity[1]*h);
  if(Math.abs(next.x-state.x-velocity[0]*h)>1e-7)velocity[0]=0;
  if(Math.abs(next.z-state.z-velocity[1]*h)>1e-7)velocity[1]=0;
  state=next;
 }
 return state;
}
