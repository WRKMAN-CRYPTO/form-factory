export function runTests(registry,validateArtifact,restoreArtifact,createLibrary){
 let count=0;const ok=(v)=>{if(!v)throw Error('Assertion '+(count+1));count++};const fails=f=>{let failed=false;try{f()}catch(e){failed=true}ok(failed)};
 const r={schema:'artifact-001',id:'old',name:'Old sword',module:'sword',version:'v1',payload:{genome:{length:3}}};
 registry.register({id:'sword',version:'v1',lifecycle:'active',capabilities:{restore:p=>p.genome.length}});
 ok(restoreArtifact(registry,r)===3);const c=validateArtifact(r);c.payload.genome.length=4;ok(r.payload.genome.length===3);
 fails(()=>validateArtifact({...r,payload:[]}));fails(()=>validateArtifact({...r,dependencies:[{}]}));fails(()=>restoreArtifact(registry,{...r,version:'v2'}));fails(()=>restoreArtifact(registry,{...r,dependencies:[{id:'missing',version:'v1'}]}));
 registry.transition('sword','v1','retired','test');ok(restoreArtifact(registry,r)===3);
 let data;const storage={getItem:()=>data,setItem:(k,v)=>{data=v}};const lib=createLibrary(storage);lib.put(r);ok(createLibrary(storage).load()[0].id==='old');fails(()=>lib.put(r));ok(lib.list().length===1);
 const newer={...r,id:'new',dependencies:[{id:'sword',version:'v1'}]};lib.put(newer);ok(createLibrary(storage).load()[1].dependencies[0].version==='v1');ok(restoreArtifact(registry,newer)===3);return count;
}