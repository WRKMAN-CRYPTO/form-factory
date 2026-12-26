// Build the physical layers with real FORM primitives. Each mesh respects FORM's budget.
(function(root){
'use strict';
function models(engine){
 const p={slate:'#444e55',slate2:'#53636c',inkblue:'#1a282f',steel:'#81929b',ice:'#97dce4',amber:'#d5a35a',brass:'#a38753',coal:'#30373a',copper:'#9a6041',bone:'#cbc2a5',cloth:'#586f70',hood:'#233f49',sole2:'#3a3229',orchid:'#b18ad6',moss:'#6b8562'};
 function build(fn){const cmds=[];let id=0;const b=(material,x,y,z,w,h,d)=>{const nx=Math.ceil(w/2.8),nz=Math.ceil(d/2.8);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)cmds.push({op:'box',id:'p'+(++id),material,center:[x-w/2+(i+.5)*w/nx,y,z-d/2+(j+.5)*d/nz],size:[w/nx,h,d/nz]})};fn(b);const f=engine(p);f.dispatch({op:'edit',commands:cmds});return{obj:f.dispatch({op:'export'}).obj,palette:p,inspection:f.dispatch({op:'inspect'})}}
 const workfloor=build(b=>{b('inkblue',0,-.16,0,7.8,.30,6.25);for(let x=0;x<8;x++)for(let z=0;z<6;z++)b((x+z)%2?'slate':'slate2',-3.4125+x*.975,-.025,-2.60+z*1.04,.955,.05,1.02);b('ice',0,.004,2.95,7.7,.008,.045);b('ice',0,.004,-2.95,7.7,.008,.045)});
 const factoryfloor=build(b=>{b('coal',0,-.16,0,7.8,.30,6.25);for(let x=0;x<8;x++)for(let z=0;z<6;z++)b((x+z)%2?'coal':'inkblue',-3.4125+x*.975,-.025,-2.60+z*1.04,.955,.05,1.02);for(let i=0;i<8;i++){b(i%2?'amber':'coal',-3.4+i*.97,.009,-2.94,.97,.018,.25);b(i%2?'amber':'coal',-3.4+i*.97,.009,2.94,.97,.018,.25)}});
 const workwall=build(b=>{b('slate',0,.95,-3.18,7.8,1.9,.19);b('steel',0,1.94,-3.18,7.8,.10,.20);for(let x=-3.6;x<4;x+=1.2)b('inkblue',x,.98,-3.03,.09,1.96,.12);b('ice',0,1.57,-3.02,7.5,.05,.06);for(let i=0;i<4;i++){let x=-2.85+1.9*i;b('inkblue',x,.06,-2.3,1.65,.12,1.1);b('steel',x,.13,-2.3,1.55,.06,1.04);b('ice',x,.165,-1.8,1.52,.02,.045)}});
 const machinery=build(b=>{b('coal',0,.95,-3.18,7.8,1.9,.21);b('brass',0,1.82,-3.02,7.8,.12,.16);for(let i=-3;i<=3;i++){b('steel',i*1.1,.95,-3.01,.16,1.9,.14);b('amber',i*1.1,1.2,-2.91,.07,.48,.09)}for(const x of [-2.9,2.9]){b('inkblue',x,.55,-2.05,1.25,1.1,1.1);b('steel',x,1.15,-2.05,1.4,.10,1.2);b('amber',x,1.24,-2.05,.95,.07,.70);}});
 const pedestal=build(b=>{b('brass',0,.075,0,2.7,.15,1.65);b('coal',0,.16,0,2.48,.03,1.43);});
 const avatar=build(b=>{b('hood',0,.65,0,.31,.36,.23);b('cloth',0,.41,0,.28,.18,.21);b('bone',0,.95,0,.22,.22,.22);b('hood',0,1.06,-.025,.27,.09,.26);b('inkblue',0,.955,.115,.17,.055,.023);for(const x of [-.095,.095]){b('sole2',x,.13,0,.13,.26,.16);b('sole2',x,.05,.05,.15,.10,.24)}for(const x of [-.205,.205]){b('cloth',x,.64,0,.11,.29,.12);b('bone',x,.45,0,.10,.10,.11)}});
 const receipt=build(b=>{b('coal',0,.02,0,.50,.04,.38);b('bone',0,.05,0,.44,.02,.32);for(let i=0;i<3;i++)b('ice',0,.065,-.09+i*.08,.28,.008,.022)});
 return {workfloor,factoryfloor,workwall,machinery,pedestal,avatar,receipt}
}
if(typeof module!=='undefined'&&module.exports)module.exports=models;else root.WModels=models;
})(globalThis);
