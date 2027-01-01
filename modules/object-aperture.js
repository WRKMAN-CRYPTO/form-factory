import {point,instance} from './spatial-composition.js';
export const VERSION='aperture-001';
export function resolve(parent,a){
 parent=instance(parent);
 if(a.parentId!==parent.id||!Array.isArray(a.corners)||a.corners.length!==4||!a.corners.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))throw Error('Invalid aperture');
 return {id:a.id,w:parent.w,destination:a.destination,behavior:a.behavior,corners:a.corners.map(p=>point(parent,p))};
}
