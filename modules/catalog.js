import {registerGeology,registerGeologyBloodline} from './geology.js?v=014d';
import {registerLocomotion} from './locomotion.js';
import './registry.js';
import './geometry.js';
import './visual.js';
import './spatial.js';
import './vigil.js';
import './../machines/tree-colony-001/form.js';
import './../machines/tree-colony-001/tree.js';
import './../work-room/table-gray-001/table.js';
import './../work-room/chair-gray-001/chair.js';
import './../work-room/rock-gray-001/rock.js';
import './../work-room/grass-lab-001/grass.js';
import './../machines/grass-colony-001/colony.js';
import './../machines/perception/profiles-001.js';
import './../machines/perception/profiles-002.js';
import './kernels/surface-001.js';
import './kernels/corridor-001.js';
import './kernels/world-gray-001.js';
import './kernels/vigil-bloodline-001.js';
 // Static catalog; optional storage shares durable lifecycle decisions.
const G=globalThis;
export const VERSION='catalog-001';
export function createCatalog(options={}){
 const r=G.FormRegistry.create(options), studio=G.FORM.studio;
 for(const [id,k,seeded,familyFounders] of [
 ['tree',G.Tree,true,true],['table',G.Table,false,false],['chair',G.Chair,false,false],
 ['rock',G.Rock,true,true],['grass',G.Grass,true,false]
 ])G.FormGeometry.registerGeometry(r,id,k,studio,{seeded,familyFounders});
 G.FormVisual.registerVisual(r,'surface',G.Surface,'surface');
 G.FormVisual.registerVisual(r,'perception',G.Perception001,'perception');
 G.FormVisual.registerVisual(r,'perception',G.Perception002,'perception');
 G.FormSpatial.registerCorridor(r,G.Corridor,studio);
 G.FormSpatial.registerWorld(r,G.World,G.Rock,G.Colony);
 G.FormVigil.registerVigil(r,G.VigilBloodline001);
 registerLocomotion(r);
 registerGeology(r);
 registerGeologyBloodline(r);
 for(const e of r.discover({lifecycle:'all'}))r.check(e.id,e.version);
 return r;
}
export function describeCatalog(r){
 return r.discover({lifecycle:'all'}).map(e=>({id:e.id,version:e.version,lifecycle:e.lifecycle,reason:e.reason,dependencies:e.dependencies,capabilities:Object.keys(e.capabilities)}));
}
