import {create,instance,normalize,add,update,remove,atWorld} from './spatial-composition.mjs';
let n=0;const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch');n++};const fail=f=>{let ok=false;try{f()}catch{ok=true}eq(ok,true)};
let s=create();for(let i=0;i<300;i++)s=add(s,{id:'i'+i,artifactId:'mother',w:i%3,x:i/10,y:-i/20,z:i,angle:i*7,scale:1+i/100});
eq(normalize(JSON.parse(JSON.stringify(s))),s);eq(atWorld(s,1).length,100);eq(new Set(s.instances.map(i=>i.artifactId)).size,1);
const t=update(s,'i0',{w:2,x:99});eq(t.instances[0].x,99);eq(s.instances[0].x,0);eq(atWorld(t,2).length,101);eq(remove(t,'i0').instances.length,299);
for(const patch of [{scale:0},{scale:-1},{x:NaN},{w:1.5},{w:-1},{angle:Infinity},{id:''},{artifactId:''}])fail(()=>instance({...s.instances[0],...patch}));
fail(()=>add(s,s.instances[0]));fail(()=>update(s,'missing',{x:1}));fail(()=>update(s,'i0',{artifactId:'other'}));fail(()=>update(s,'i0',{id:'other'}));fail(()=>normalize({schema:'wrong',instances:[]}));eq(instance({...s.instances[0],mesh:{}}),s.instances[0]);
console.log(n+' assertions passed');