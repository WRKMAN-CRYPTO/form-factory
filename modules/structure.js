export function structure(kind,w=4,h=3,t=.25){
 if(!['floor','wall','ceiling','window','door'].includes(kind)||![w,h,t].every(Number.isFinite)||w<1||h<1||t<=0)throw Error('Invalid structure');
 const lines=[];let n=0;
 function box(x,y,z,a,b,c,region){if(Math.min(a,b,c)<=0)throw Error('Invalid box');lines.push('usemtl '+region);for(const [i,j,k] of [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]])lines.push('v '+[x+i*a,y+j*b,z+k*c].join(' '));for(const f of [[1,3,2],[1,4,3],[5,6,7],[5,7,8],[1,2,6],[1,6,5],[4,8,7],[4,7,3],[1,5,8],[1,8,4],[2,3,7],[2,7,6]])lines.push('f '+f.map(i=>i+n).join(' '));n+=8}
 if(kind==='floor'||kind==='ceiling')box(-w/2,kind==='floor'?-t:0,-h/2,w,t,h,'slab');
 else if(kind==='wall')box(-w/2,0,-t/2,w,h,t,'wall');
 else {const side=w*.25, bottom=kind==='window'?h*.3:0, top=h*.8;box(-w/2,0,-t/2,side,h,t,'jamb');box(w/2-side,0,-t/2,side,h,t,'jamb');if(bottom)box(-w/2+side,0,-t/2,w-2*side,bottom,t,'sill');box(-w/2+side,top,-t/2,w-2*side,h-top,t,'lintel')}
 return {version:'structure-001',kind,dimensions:{w,h,t},obj:lines.join('\n')};
}
