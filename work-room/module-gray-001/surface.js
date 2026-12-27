import '../../modules/kernels/surface-shader-001.js';
export function createSurface(registry,artifact=null){
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});
 if(!gl||!gl.getExtension('OES_standard_derivatives'))throw Error('Surface WebGL unavailable');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,SurfaceShader.VERTEX));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,SurfaceShader.FRAGMENT.replace('uniform float floorMode','uniform float perceptionOn,ambientP,keyP,warmthP,saturationP,contrastP,exposureP;\nuniform float floorMode').replace('gl_FragColor=vec4(clamp(outColor,0.,1.),1.);',`if(perceptionOn>.5){vec3 tint=vec3(1.+warmthP*.20,1.+warmthP*.035,1.-warmthP*.26);outColor=col*(ambientP*vec3(1.-warmthP*.112,1.-warmthP*.0196,1.+warmthP*.1456)+keyP*nl*tint)+spec*tint*keyP;outColor=mix(vec3(dot(outColor,vec3(.2126,.7152,.0722))),outColor,saturationP);outColor=((outColor-.5)*contrastP+.5)*exposureP;}gl_FragColor=vec4(clamp(outColor,0.,1.),1.);`)));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const call=(c,...args)=>registry.invoke('rock','rock-genome-001',c,args),model=artifact||call('generate',call('founders','boulder')[0]);
 const v=[],f=[],regions=[];let region='default';for(const l of model.obj.split('\n')){const [op,...a]=l.trim().split(/\s+/);if(op==='v')v.push(a.map(Number));if(op==='usemtl')region=a[0]||'default';if(op==='f'){f.push(a.map(x=>parseInt(x)-1));regions.push(region)}}
 const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const smooth=v.map(()=>[0,0,0]),ns=f.map(t=>{const [a,b,c]=t.map(i=>v[i]),n=cross(sub(b,a),sub(c,a));for(const i of t)for(let j=0;j<3;j++)smooth[i][j]+=n[j];return norm(n)});
 const data=f.flatMap((t,j)=>t.flatMap(i=>[...v[i],...norm(norm(smooth[i]).map((x,k)=>x*.64+ns[j][k]*.36))]));
 if(data.some(x=>!Number.isFinite(x)))throw Error('Invalid surface mesh');
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 const u=Object.fromEntries('right up toward center scale aspect baseColor lightDir detail structure finish floorMode clay colorOn reliefOn lightOn perceptionOn ambientP keyP warmthP saturationP contrastP exposureP'.split(' ').map(n=>[n,gl.getUniformLocation(p,n)]));
 const lo=v[0].map((_,i)=>Math.min(...v.map(q=>q[i]))),hi=v[0].map((_,i)=>Math.max(...v.map(q=>q[i]))),center=lo.map((x,i)=>(x+hi[i])/2),radius=Math.hypot(...hi.map((x,i)=>(x-lo[i])/2));
 const runs=[];regions.forEach((name,i)=>{const last=runs.at(-1);if(last?.name===name)last.count+=3;else runs.push({name,start:i*3,count:3})});
 function paint(ctx,g,x,y,w,h,yaw,clay,assignments={},perception=null){
 const d=Math.min(devicePixelRatio||1,1.5),W=Math.max(2,Math.round((w-8)*d)),H=Math.max(2,Math.round((h-28)*d));if(cv.width!==W)cv.width=W;if(cv.height!==H)cv.height=H;
 gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.clearColor(.15,.17,.19,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,b);
 ['pos','normal'].forEach((n,i)=>{const a=gl.getAttribLocation(p,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,24,i*12)});
 const pitch=.32,t=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,-Math.sin(yaw)];
 for(const [n,val] of Object.entries({right,up:norm(cross(t,right)),toward:t,center,lightDir:[-.43,.74,.51],baseColor:[g.red,g.green,g.blue]}))gl.uniform3fv(u[n],val);
 for(const [n,val] of Object.entries({detail:[g.grain,g.grainScale,g.strata,g.layerScale],structure:[g.fractures,g.veins,g.relief,g.roughness],finish:[g.moss,g.mossScale,g.weathering,0]}))gl.uniform4fv(u[n],val);
 for(const [n,val] of Object.entries({scale:radius*1.12*Math.max(1,H/W),aspect:W/H,floorMode:0,clay:clay?1:0,colorOn:1,reliefOn:1,lightOn:1}))gl.uniform1f(u[n],val);
 const qP=perception?.profile;gl.uniform1f(u.perceptionOn,qP?1:0);if(qP){const a=qP.azimuth*Math.PI/180,e=qP.elevation*Math.PI/180;gl.uniform3fv(u.lightDir,[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)]);for(const k of ['ambient','key','warmth','saturation','contrast','exposure'])gl.uniform1f(u[k+'P'],qP[k]);}for(const run of runs){const q=Object.hasOwn(assignments,run.name)?assignments[run.name]:g;gl.uniform3fv(u.baseColor,[q.red,q.green,q.blue]);gl.uniform4fv(u.detail,[q.grain,q.grainScale,q.strata,q.layerScale]);gl.uniform4fv(u.structure,[q.fractures,q.veins,q.relief,q.roughness]);gl.uniform4fv(u.finish,[q.moss,q.mossScale,q.weathering,0]);gl.drawArrays(gl.TRIANGLES,run.start,run.count);}ctx.drawImage(cv,x+4,y+24,w-8,h-28);
 }
 return {paint,regions:[...new Set(regions)],triangles:f.length,dispose(){gl.deleteBuffer(b);gl.deleteProgram(p);gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}
