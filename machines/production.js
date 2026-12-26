// A cartridge declares its recipe. Grass and every tree use the same production lifecycle.
import {GRASS_MACHINE,GRASS_BLUEPRINT,validGrass,grassStart,grassAdvance,validGrassCheckpoint,verifyGrass,grassArtifact} from './grass.js';
import {TREE_MACHINES,TREE_BLUEPRINTS,validTree,treeBatch,treeArtifact} from './trees.js';
import {PERCEPTION_MACHINES,PERCEPTION_BLUEPRINTS,validPerception,perceptionBatch,perceptionArtifact} from './perception.js';
const grass={machine:GRASS_MACHINE,blueprint:GRASS_BLUEPRINT,unit:'colonies',receipt:'GRASS COLONIES VERIFIED',field:'colonies',start:grassStart,advance:grassAdvance,validCheckpoint:validGrassCheckpoint,verify:verifyGrass,artifact:grassArtifact,valid:c=>validGrass(c.quantity,c.tufts),fields:c=>({quantity:c.quantity,tufts:c.tufts}),error:'Grass order: 1–20 colonies, 40–900 tufts each'};
const trees=TREE_MACHINES.map((machine,i)=>({machine,blueprint:TREE_BLUEPRINTS[i],unit:'trees',receipt:'TREE SPECIMENS VERIFIED',...treeBatch,artifact:treeArtifact,valid:c=>validTree(machine.family,c.quantity),fields:c=>({quantity:c.quantity,family:machine.family}),error:'Tree order: 1–20 specimens'}));
const perception=PERCEPTION_MACHINES.map((machine,i)=>({machine,blueprint:PERCEPTION_BLUEPRINTS[i],unit:'renderers',receipt:'RENDER PROFILES VERIFIED',...perceptionBatch,artifact:perceptionArtifact,valid:c=>validPerception(machine.perception,c.quantity),fields:c=>({quantity:c.quantity,perception:machine.perception}),error:'Perception order: 1–20 renderers'}));
export const cartridges=[grass,...trees,...perception];
export const cartridge=id=>cartridges.find(c=>c.machine.id===id);
