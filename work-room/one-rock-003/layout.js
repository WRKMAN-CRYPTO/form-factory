export function layout(mode,seed=77){let s=seed>>>0;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),out=[];const add=(x,y,z,scale,layer,angle=r()*6.283)=>out.push({x,y,z,scale,layer,angle,tilt:(r()-.5)*.55,roll:(r()-.5)*.55});if(mode===4)return [{x:0,y:0,z:0,scale:1,angle:0,tilt:0,roll:0,layer:'source'}];
const mass=(x,y,z,k,front=0)=>{add(x,y,z,k,'mass');for(let i=0;i<5;i++){const a=front+(r()-.5)*2.8,rad=k*(.65+r()*.35);const xx=x+Math.sin(a)*rad,zz=z+Math.cos(a)*rad,yy=y+k*(.12+r()*.65);add(xx,yy,zz,k*(.25+r()*.18),'structure');for(let j=0;j<3;j++){const dx=xx+(r()-.5)*k*.65,dz=zz+(r()-.5)*k*.65;add(dx,yy+(r()-.5)*k*.25,dz,.8+r()*1.2,'detail')}}for(let i=0;i<12;i++){const a=front+(r()-.5)*3.4,rad=k*(.8+r()*.6);add(x+Math.sin(a)*rad,-.2-r()*.25,z+Math.cos(a)*rad,.1+r()*.4,'debris')}};
if(mode===0){for(let i=-2;i<=2;i++)mass(i*9,-5,-5+Math.sin(i)*2,10+r()*3)}
if(mode===1){mass(0,-5,-5,19);mass(-12,-5,-3,10,-.5);mass(12,-5,-4,11,.5);mass(0,-4,8,8)}
if(mode===2){for(const side of [-1,1])for(let j=-1;j<=1;j++)mass(side*12,-5,j*15,10+r()*2,-side*Math.PI/2)}
if(mode===3){for(let i=-2;i<=2;i++)mass(i*10,-8,-9+Math.sin(i)*4,10+r()*4)}
// Buried broad foundation copies, then irregular small exposed fragments.
for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){add(i*11+(r()-.5)*2,-9+r()*.5,j*11+(r()-.5)*2,6+r()*.8,'foundation');for(let k=0;k<2;k++)add(i*11+(r()-.5)*9,-.6-r()*.5,j*11+(r()-.5)*9,.6+r()*1.1,'detail')}
return out}
