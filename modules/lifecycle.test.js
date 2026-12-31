export function testLifecycle(create){
 let n=0;const ok=x=>{if(!x)throw Error('Lifecycle assertion '+(n+1));n++};const fails=f=>{let bad=false;try{f()}catch(e){bad=true}ok(bad)};
 let raw=null,fail=false;const storage={getItem:()=>raw,setItem:(k,v)=>{if(fail)throw Error('quota');raw=v}};
 const open=(options={storage})=>{const r=create(options);for(const version of ['v1','v2'])r.register({id:'test',version,lifecycle:'experimental',capabilities:{generate:()=>1,restore:()=>2}});return r};
 let r=open();ok(r.resolve('test','v1').lifecycle==='experimental');r.transition('test','v1','active','approved');r=open();ok(r.discover().length===1);ok(r.resolve('test','v1').reason==='approved');ok(r.resolve('test','v2').lifecycle==='experimental');r.transition('test','v1','retired','superseded');r=open();fails(()=>r.invoke('test','v1','generate'));ok(r.invoke('test','v1','restore',[],{restore:true})===2);fail=true;fails(()=>r.transition('test','v1','active','retry'));ok(r.resolve('test','v1').lifecycle==='retired');ok(open().resolve('test','v1').lifecycle==='retired');ok(open({}).resolve('test','v1').lifecycle==='experimental');raw='{}';fails(()=>open());return n;
}
