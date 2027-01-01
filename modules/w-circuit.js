export function circuit(){
 const nodes=new Map(),links=new Map();
 function add(id,w,kind,fn){if(nodes.has(id)||!['sensor','actuator','not','and'].includes(kind))throw Error('Invalid node');nodes.set(id,{id,w,kind,fn,value:false})}
 function connect(from,to,port=0){const a=nodes.get(from),b=nodes.get(to);if(!a||!b||a.kind==='actuator'||b.kind==='sensor'||!Number.isInteger(port)||port<0||port>=(b.kind==='and'?2:1))throw Error('Invalid socket');links.set(to+':'+port,{from,to,port})}
 function disconnect(to,port=0){links.delete(to+':'+port)}
 function tick(){const prev=new Map([...nodes].map(([id,n])=>[id,n.value]));const input=(id,p)=>{const l=links.get(id+':'+p);return l?!!prev.get(l.from):false};for(const n of nodes.values()){if(n.kind==='sensor')n.value=!!n.fn();else if(n.kind==='not')n.value=links.has(n.id+':0')&&!input(n.id,0);else if(n.kind==='and')n.value=input(n.id,0)&&input(n.id,1);else n.value=input(n.id,0)}for(const n of nodes.values())if(n.kind==='actuator')n.fn(n.value)}
 return {nodes,links,add,connect,disconnect,tick,snapshot:()=>({nodes:[...nodes.values()].map(({id,w,kind})=>({id,w,kind})),links:[...links.values()]})}
}
