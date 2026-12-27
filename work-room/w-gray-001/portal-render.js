// Single-canvas FORM scene and specimen renderer. Scene assets come from the existing cartridges.
(function(root){
'use strict';
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
function roomModels(studio){
 const p={floor0:'#775846',floor1:'#86654d',floor2:'#694e3d',floor3:'#947257',stone0:'#696a62',stone1:'#77776d',stone2:'#5c605a',beam:'#453b31',trim:'#a48a63',window:'#7598a0',earth:'#7a8556',earth2:'#68754b',base:'#3f4940'};
 function build(fn){const commands=[];let i=0;const box=(mat,x,y,z,w,h,d)=>{const nx=Math.ceil(w/2.8),nz=Math.ceil(d/2.8);for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++)commands.push({op:'box',id:'part-'+(++i),material:mat,center:[x-w/2+(ix+.5)*w/nx,y,z-d/2+(iz+.5)*d/nz],size:[w/nx,h,d/nz]})};fn(box);const s=studio(p);s.dispatch({op:'edit',commands});const e=s.dispatch({op:'export'});return{obj:e.obj,palette:p,inspection:s.dispatch({op:'inspect'})}}
 const floor=build(b=>{b('beam',0,-.16,0,7.8,.29,6.25);for(let j=0;j<12;j++){const z=-2.87+j*.52;for(let i=0;i<4;i++){const x=-2.925+i*1.95; b('floor'+((j*7+i*3)%4),x,-.022,z,1.939,.044,.507)}}});
 const yard=build(b=>{b('base',0,-.18,0,7.8,.30,6.25);for(let z=0;z<6;z++)for(let x=0;x<8;x++)b((x*7+z*3)%4?'earth':'earth2',-3.4125+x*.975,-.027,-2.60+z*1.04,.975,.055,1.04)});
 function wall(back){return build(b=>{const w=back?7.8:6.22,at=(m,p,y,l,h,d=.19)=>back?b(m,p,y,-3.14,l,h,d):b(m,-3.93,y,p,d,h,l);
 // Stone bottom, raised timber framing and window apertures.
 for(let j=0;j<3;j++)for(let i=0;i<Math.ceil(w/.95);i++){let n=Math.ceil(w/.95),l=w/n;at('stone'+((i+j*2)%3),-w/2+(i+.5)*l,.155+j*.31,l-.013,.297,.21)}
 at('beam',0,.995,w,.14,.26);at('beam',0,2.49,w,.20,.27);
 for(const x of [-w/2+.1,0,w/2-.1])at('beam',x,1.73,.19,1.49,.24);
 for(const x of [-w*.25,w*.25]){
  const span=w*.5-.22,win=back?1.12:.94;
  at('stone1',x,1.18,span,.25);at('stone0',x,2.25,span,.28);
  at('stone0',x-(span+win)/4,1.72,(span-win)/2,.84);at('stone2',x+(span+win)/4,1.72,(span-win)/2,.84);
  at('trim',x,1.31,win+.10,.085,.28);at('trim',x,2.12,win+.10,.085,.28);for(const dx of [-win/2,0,win/2])at('trim',x+dx,1.72,.07,.81,.25);
  // Colored window backing sits slightly behind the mullions.
  if(back)b('window',x,1.72,-3.205,win,.74,.03);else b('window',-3.995,1.72,x,.03,.74,win);
 }
 at('beam',0,.12,w,.15,.28);
 })}return{floor,yard,back:wall(true),side:wall(false)}
}
function Renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const surfaceOK=!!gl.getExtension('OES_standard_derivatives')&&!!root.SurfaceShader;
 const surfaceSource=surfaceOK?root.SurfaceShader.FRAGMENT.replace('varying vec3 vP,vN;','').replace('void main(){','void surfaceMain(){').replace('vec3 p=vP,n=normalize(vN);','vec3 p=local,n=normalize(normal);').replace('perturb(n,p,height*filterBump)','perturb(n,world,height*filterBump)').replace('uniform vec3 baseColor,lightDir,toward;','uniform vec3 baseColor,lightDir,toward;').replace('#extension GL_OES_standard_derivatives : enable',''):'';
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,nor,rgb;uniform vec4 instance,orientation;uniform vec3 pivot;uniform float rigid;uniform vec3 scale,center,right,up,toward;uniform float viewScale,aspect,yOffset;
 varying vec3 color,world,normal,local;
 vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 void main(){
 vec3 p=pos*scale;
 world=vec3(instance.z*p.x+instance.w*p.z,p.y,-instance.w*p.x+instance.z*p.z)+vec3(instance.x,yOffset,instance.y);
 vec3 n=nor/max(scale,vec3(.001));
 normal=normalize(vec3(instance.z*n.x+instance.w*n.z,n.y,-instance.w*n.x+instance.z*n.z));
 if(rigid>.5){world=qrot(orientation,(pos-pivot)*scale)+vec3(instance.x,yOffset,instance.y);normal=normalize(qrot(orientation,n));}
 vec3 d=world-center;gl_Position=vec4(dot(d,right)/(viewScale*aspect),dot(d,up)/viewScale,-dot(d,toward)/30.,1.);
 local=pos;color=rgb;
 }`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 ${surfaceOK?'#extension GL_OES_standard_derivatives : enable':''}
 precision ${surfaceOK?'highp':'mediump'} float;varying vec3 color,world,normal,local;uniform vec3 lightTint,ambient,pickColor;uniform float mode,picking;uniform sampler2D portalImage;uniform float useSurface;
 ${surfaceSource}
 void main(){
 if(picking>.5){gl_FragColor=vec4(pickColor,1.);return;}
 if(mode>3.5){gl_FragColor=texture2D(portalImage,local.xy+vec2(.5));return;}
 if(mode>2.5){float d=length(local.xz);float a=(1.-smoothstep(.85,1.,d))*smoothstep(.71,.82,d);gl_FragColor=vec4(.91,.74,.39,a*.92);return;}
 if(mode>1.5){float d=dot(local.xz,local.xz);gl_FragColor=vec4(.055,.047,.04,.27*pow(max(0.,1.-d),2.));return;}
 ${surfaceOK?'if(useSurface>.5){surfaceMain();return;}':''}
 vec3 n=normalize(normal);float key=max(0.,dot(n,normalize(vec3(-.55,.79,.54))));
 vec3 lamp=vec3(-2.7,2.3,-2.4)-world;float l=max(0.,dot(n,normalize(lamp)))/(1.+.42*dot(lamp,lamp));
 vec3 col=color*(ambient+lightTint*(.29+.55*key)+vec3(.40,.18,.055)*l);
 float grain=.014*sin(local.z*95.+2.*sin(local.x*9.+local.y*7.));
 col+=grain*color;gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const at=['pos','nor','rgb'].map(k=>gl.getAttribLocation(program,k)),u=Object.fromEntries(['instance','scale','center','right','up','toward','viewScale','aspect','yOffset','lightTint','ambient','pickColor','mode','picking','portalImage','orientation','pivot','rigid','useSurface','baseColor','lightDir','detail','structure','finish','floorMode','clay','colorOn','reliefOn','lightOn'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const mesh=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return{b,n:data.length/9}}
 function parse(m){let vs=[],d=[],c,region='default',runs=[];for(const line of m.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')vs.push(p.map(Number));else if(op==='usemtl'){region=p[0];const hex=m.palette[region];c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,z]=p.map(i=>vs[Number(i)-1]),n=unit(cross(sub(b,a),sub(z,a)));const start=d.length/9,last=runs[runs.length-1];if(last?.region===region)last.count+=3;else runs.push({region,start,count:3});for(const v of [a,b,z])d.push(...v,...n,...c)}}if(d.length!==m.inspection.triangles*27||d.some(v=>!Number.isFinite(v)))throw Error('Invalid FORM triangle stream');return {...mesh(d),bounds:m.inspection.bounds_m,runs,profiles:m.profiles||null}}
 const disk=mesh([[-1,0,-1],[1,0,1],[1,0,-1],[-1,0,-1],[-1,0,1],[1,0,1]].flatMap(p=>[...p,0,1,0,0,0,0]));
 const plane=mesh([[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,-.5,0],[.5,.5,0],[-.5,.5,0]].flatMap(p=>[...p,0,0,1,1,1,1]));
 function target(w=256,h=256){const t=gl.createTexture(),f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Portal framebuffer incomplete');gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);return {t,f,d,w,h}}
 function bindTarget(t){gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,t?.f||null)}
 function aperture(t,p,pick=0){if(!pick){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u.portalImage,0)}draw(plane,{x:p.x,y:p.y,z:p.z+.035,size:[p.width,p.height,1]},pick?0:4,pick);gl.bindTexture(gl.TEXTURE_2D,null)}
 function releaseTarget(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f);gl.deleteRenderbuffer(t.d)}
 function project(x,y,z){const c=camera,d=[x,y,z].map((v,i)=>v-c.center[i]);return [.5+dot(d,c.right)/(2*c.scale*c.aspect),.5-dot(d,c.up)/(2*c.scale)]}
 let camera=null,calls=0,tris=0;
 function resize(){const r=Math.min(1.75,devicePixelRatio||1),w=Math.max(2,Math.round(canvas.clientWidth*r)),h=Math.max(2,Math.round(canvas.clientHeight*r));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}return[w,h]}
 function clear(w,h){gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.clearColor(.105,.128,.124,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);calls=tris=0}
 const colors={hearth:[[1.0,.80,.57],[.40,.43,.45]],day:[[.92,.98,1.0],[.48,.49,.50]],moon:[[.48,.69,.98],[.21,.28,.39]]};
 function view(x,y,w,h,cam,look='hearth',pick=false){gl.viewport(x,y,w,h);gl.scissor(x,y,w,h);gl.clearColor(pick?0:.105,pick?0:.128,pick?0:.124,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);
 const toward=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)],right=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],up=unit(cross(toward,right));
 camera={center:cam.center,right,up,toward,scale:cam.scale,aspect:w/h};for(const k of ['center','right','up','toward'])gl.uniform3fv(u[k],camera[k]);gl.uniform1f(u.viewScale,cam.scale);gl.uniform1f(u.aspect,w/h);const c=colors[look]||colors.hearth;gl.uniform3fv(u.lightTint,c[0]);gl.uniform3fv(u.ambient,c[1]);gl.uniform1f(u.picking,pick?1:0);
 }
 function draw(m,o={},mode=0,id=0){const angle=(o.angle||0)*Math.PI/180,scale=o.size||[o.scale||1,o.scale||1,o.scale||1];gl.uniform4f(u.instance,o.x||0,o.z||0,Math.cos(angle),Math.sin(angle));gl.uniform3fv(u.scale,scale);gl.uniform1f(u.yOffset,o.y||0);gl.uniform1f(u.mode,mode);gl.uniform1f(u.rigid,o.q?1:0);gl.uniform4fv(u.orientation,o.q||[0,0,0,1]);gl.uniform3fv(u.pivot,o.pivot||[0,0,0]);gl.uniform3f(u.pickColor,(id&255)/255,((id>>8)&255)/255,((id>>16)&255)/255);
 gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
 if(mode>=2&&mode<4){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}if(surfaceOK&&m.profiles&&mode===0&&!id){gl.uniform1f(u.useSurface,1);gl.uniform3fv(u.lightDir,[-.55,.79,.54]);for(const k of ['colorOn','reliefOn','lightOn'])gl.uniform1f(u[k],1);for(const k of ['floorMode','clay'])gl.uniform1f(u[k],0);for(const run of m.runs){const q=m.profiles[run.region];if(!q){gl.uniform1f(u.useSurface,0)}else{gl.uniform1f(u.useSurface,1);gl.uniform3fv(u.baseColor,[q.red,q.green,q.blue]);gl.uniform4fv(u.detail,[q.grain,q.grainScale,q.strata,q.layerScale]);gl.uniform4fv(u.structure,[q.fractures,q.veins,q.relief,q.roughness]);gl.uniform4fv(u.finish,[q.moss,q.mossScale,q.weathering,0])}gl.drawArrays(gl.TRIANGLES,run.start,run.count)}gl.uniform1f(u.useSurface,0)}else{gl.uniform1f(u.useSurface,0);gl.drawArrays(gl.TRIANGLES,0,m.n)}if(mode>=2&&mode<4){gl.depthMask(true);gl.disable(gl.BLEND)}calls++;tris+=m.n/3}
 function shadow(m,o,selected=false){const b=m.bounds,s=o.scale||1,rx=Math.max(.1,(b[0][1]-b[0][0])*s*.70),rz=Math.max(.1,(b[2][1]-b[2][0])*s*.70);draw(disk,{...o,q:null,pivot:null,y:.005,size:[rx,1,rz]},2);if(selected)draw(disk,{...o,q:null,pivot:null,y:.009,size:[rx*1.15,1,rz*1.15]},3)}
 function ground(px,py){if(!camera)return null;const c=camera,a=(px*2-1)*c.scale*c.aspect,b=(1-py*2)*c.scale;const p=c.center.map((v,i)=>v+a*c.right[i]+b*c.up[i]),t=-p[1]/c.toward[1];return [p[0]+t*c.toward[0],p[2]+t*c.toward[2]]}
 function read(px,py){const v=new Uint8Array(4);gl.readPixels(Math.max(0,Math.min(canvas.width-1,Math.floor(px*canvas.width))),Math.max(0,Math.min(canvas.height-1,Math.floor((1-py)*canvas.height))),1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);return v[0]+256*v[1]+65536*v[2]}
 function finish(){gl.disable(gl.SCISSOR_TEST);return{calls,tris}}

 // Screen-space UI texture, rasterized offscreen and composited into the same visible WebGL canvas.
 const uiCanvas=document.createElement('canvas'),uiCtx=uiCanvas.getContext('2d'),uiTex=gl.createTexture(),uiBuf=gl.createBuffer(),uiProgram=gl.createProgram();
 gl.attachShader(uiProgram,shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x*.5+.5,.5-p.y*.5);}'));
 gl.attachShader(uiProgram,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 uv; uniform sampler2D image; void main(){gl_FragColor=texture2D(image,uv);}'));
 gl.linkProgram(uiProgram);if(!gl.getProgramParameter(uiProgram,gl.LINK_STATUS))throw Error('UI shader link failed');
 const uiAt=gl.getAttribLocation(uiProgram,'p'),uiSampler=gl.getUniformLocation(uiProgram,'image');
 gl.bindBuffer(gl.ARRAY_BUFFER,uiBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 function overlay(paint){
 const w=canvas.width,h=canvas.height,cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
 if(uiCanvas.width!==w||uiCanvas.height!==h){uiCanvas.width=w;uiCanvas.height=h}
 uiCtx.setTransform(w/cw,0,0,h/ch,0,0);uiCtx.clearRect(0,0,cw,ch);paint(uiCtx,cw,ch);
 gl.useProgram(uiProgram);gl.viewport(0,0,w,h);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,uiTex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,uiCanvas);gl.uniform1i(uiSampler,0);
 for(const i of at)gl.disableVertexAttribArray(i);gl.bindBuffer(gl.ARRAY_BUFFER,uiBuf);gl.enableVertexAttribArray(uiAt);gl.vertexAttribPointer(uiAt,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(uiAt);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);
 }
 return {gl,parse,resize,clear,view,draw,shadow,ground,read,finish,target,bindTarget,aperture,project,releaseTarget,overlay,release:m=>gl.deleteBuffer(m.b)}
}
root.PortalRender={Renderer,roomModels};
})(globalThis);
