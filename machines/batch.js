// Shared bounded, deterministic production checkpoints. Preserve existing artifact field names.
export function canonical(x){return Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x}
export function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b))}
export function digest(value){let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(value);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
export function batchRecipe(field,manufacture){
 const start=()=>({next:0,[field]:[],computeMs:0});
 function advance(cp,order,budget=2){
  if(!Number.isInteger(budget)||budget<1||budget>3)throw Error('Invalid batch budget');
  const begin=performance.now(),items=cp[field].slice(),end=Math.min(order.quantity,cp.next+budget);
  for(let i=cp.next;i<end;i++)items.push(manufacture(order,i));
  return {next:end,[field]:items,computeMs:cp.computeMs+performance.now()-begin};
 }
 function validCheckpoint(cp,prev,order){
  return !!cp&&Number.isInteger(cp.next)&&cp.next>prev.next&&cp.next<=Math.min(order.quantity,prev.next+3)&&Array.isArray(cp[field])&&cp[field].length===cp.next&&Number.isFinite(cp.computeMs)&&cp.computeMs>=prev.computeMs&&cp.computeMs<=1e7&&cp[field].every((x,i)=>same(x,i<prev.next?prev[field][i]:manufacture(order,i)));
 }
 function verify(cp,order){return !!cp&&cp.next===order.quantity&&Array.isArray(cp[field])&&cp[field].length===order.quantity&&new Set(cp[field].map(x=>x.seed)).size===order.quantity&&cp[field].every((x,i)=>same(x,manufacture(order,i)))}
 return {field,start,advance,validCheckpoint,verify};
}
