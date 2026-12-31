(function(root){
'use strict';
function analog(x,z,dead=.12){const m=Math.hypot(x,z),k=m<=dead?0:(Math.min(1,m)-dead)/((1-dead)*m);return [x*k,z*k]}
function create(){
 const stick={id:null,x:0,z:0};let look=null;
 function claimStick(id){if(stick.id!==null||look?.id===id)return false;stick.id=id;return true}
 function claimLook(id,x,y){if(look||stick.id===id)return false;look={id,x,y};return true}
 function updateStick(id,x,z){if(stick.id!==id||id===null)return false;[stick.x,stick.z]=analog(x,z);return true}
 function updateLook(id,x,y){if(look?.id!==id||!look)return null;const delta=[x-look.x,y-look.y];look={id,x,y};return delta}
 function release(id){const moved=stick.id!==null&&stick.id===id;if(moved)Object.assign(stick,{id:null,x:0,z:0});if(look?.id===id)look=null;return moved}
 function reset(){Object.assign(stick,{id:null,x:0,z:0});look=null}
 return {stick,get look(){return look},claimStick,claimLook,updateStick,updateLook,release,reset};
}
root.FormInput=Object.freeze({VERSION:'input-001',analog,create});
})(globalThis);
