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
 const surfaceSource=surfaceOK?root.SurfaceShader.FRAGMENT.replace('varying vec3 vP,vN;','').replace('void main(){','void surfaceMain(){').replace('float rough=mix','if(bufferPass>1.5){gl_FragColor=vec4(n*.5+.5,clamp(gl_FragCoord.z*.5+.15,0.,.98));return;}if(bufferPass>.5){gl_FragColor=vec4(col,1.);return;}float rough=mix').replace('vec3 p=vP,n=normalize(vN);','vec3 p=local,n=normalize(normal);').replace('perturb(n,p,height*filterBump)','perturb(n,world,height*filterBump)').replace('uniform vec3 baseColor,lightDir,toward;','uniform vec3 baseColor,lightDir,toward;').replace('#extension GL_OES_standard_derivatives : enable',''):'';
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,nor,rgb;uniform vec4 instance,orientation;uniform vec3 pivot;uniform float rigid;uniform vec3 scale,center,right,up,toward;uniform float viewScale,aspect,yOffset,perspective,focal;uniform vec4 offAxis;uniform vec2 offAxisDepth;uniform float asymmetric;
 varying vec3 color,world,normal,local;
 vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 void main(){
 vec3 p=pos*scale;
 world=vec3(instance.z*p.x+instance.w*p.z,p.y,-instance.w*p.x+instance.z*p.z)+vec3(instance.x,yOffset,instance.y);
 vec3 n=nor/max(scale,vec3(.001));
 normal=normalize(vec3(instance.z*n.x+instance.w*n.z,n.y,-instance.w*n.x+instance.z*n.z));
 if(rigid>.5){world=qrot(orientation,(pos-pivot)*scale)+vec3(instance.x,yOffset,instance.y);normal=normalize(qrot(orientation,n));}
 vec3 d=world-center;gl_Position=vec4(dot(d,right)/(viewScale*aspect),dot(d,up)/viewScale,-dot(d,toward)/30.,1.);
 if(perspective>.5){float z=-dot(d,toward);gl_Position=vec4(dot(d,right)*focal/aspect,dot(d,up)*focal,1.0010005*z-.10005,z);}
 if(asymmetric>.5){float z=-dot(d,toward);gl_Position=vec4(dot(d,right)*offAxis.x+z*offAxis.z,dot(d,up)*offAxis.y+z*offAxis.w,offAxisDepth.x*z+offAxisDepth.y,z);}
 local=pos;color=rgb;
 }`));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`
 ${surfaceOK?'#extension GL_OES_standard_derivatives : enable':''}
 precision ${surfaceOK?'highp':'mediump'} float;varying vec3 color,world,normal,local;uniform vec3 lightTint,ambient,pickColor;uniform float mode,picking;uniform sampler2D portalImage;uniform vec2 portalClip;uniform float useSurface,bufferPass;uniform vec4 exitClip;uniform float clipEnabled;
 ${surfaceSource}
 void main(){
 if(clipEnabled>.5&&dot(world,exitClip.xyz)<exitClip.w)discard;
 if(picking>.5){gl_FragColor=vec4(pickColor,1.);return;}
 if(mode>3.5){gl_FragColor=any(greaterThan(abs(local.xy),portalClip*.5))?vec4(.105,.128,.124,1.):texture2D(portalImage,local.xy+vec2(.5));return;}
 if(mode>2.5){float d=length(local.xz);float a=(1.-smoothstep(.85,1.,d))*smoothstep(.71,.82,d);gl_FragColor=vec4(.91,.74,.39,a*.92);return;}
 if(mode>1.5){float d=dot(local.xz,local.xz);gl_FragColor=vec4(.055,.047,.04,.27*pow(max(0.,1.-d),2.));return;}
 ${surfaceOK?'if(useSurface>.5){surfaceMain();return;}':''}
 vec3 n=normalize(normal);if(bufferPass>1.5){gl_FragColor=vec4(n*.5+.5,clamp(gl_FragCoord.z*.5+.15,0.,.98));return;}if(bufferPass>.5){gl_FragColor=vec4(color,1.);return;}float key=max(0.,dot(n,normalize(vec3(-.55,.79,.54))));
 vec3 lamp=vec3(-2.7,2.3,-2.4)-world;float l=max(0.,dot(n,normalize(lamp)))/(1.+.42*dot(lamp,lamp));
 vec3 col=color*(ambient+lightTint*(.29+.55*key)+vec3(.40,.18,.055)*l);
 float grain=.014*sin(local.z*95.+2.*sin(local.x*9.+local.y*7.));
 col+=grain*color;gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const at=['pos','nor','rgb'].map(k=>gl.getAttribLocation(program,k)),u=Object.fromEntries(['offAxis','offAxisDepth','asymmetric','exitClip','clipEnabled','instance','scale','center','right','up','toward','viewScale','aspect','yOffset','perspective','focal','lightTint','ambient','pickColor','mode','picking','portalImage','portalClip','orientation','pivot','rigid','useSurface','bufferPass','baseColor','lightDir','detail','structure','finish','floorMode','clay','colorOn','reliefOn','lightOn'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const mesh=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return{b,n:data.length/9}}
 function parse(m){let vs=[],d=[],c,region='default',runs=[];for(const line of m.obj.split('\n')){const [op,...p]=line.split(' ');if(op==='v')vs.push(p.map(Number));else if(op==='usemtl'){region=p[0];const hex=m.palette[region];c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}else if(op==='f'){const [a,b,z]=p.map(i=>vs[Number(i)-1]),n=unit(cross(sub(b,a),sub(z,a)));const start=d.length/9,last=runs[runs.length-1];if(last?.region===region)last.count+=3;else runs.push({region,start,count:3});for(const v of [a,b,z])d.push(...v,...n,...c)}}if(d.length!==m.inspection.triangles*27||d.some(v=>!Number.isFinite(v)))throw Error('Invalid FORM triangle stream');return {...mesh(d),bounds:m.inspection.bounds_m,runs,profiles:m.profiles||null}}
 const disk=mesh([[-1,0,-1],[1,0,1],[1,0,-1],[-1,0,-1],[-1,0,1],[1,0,1]].flatMap(p=>[...p,0,1,0,0,0,0]));
 const plane=mesh([[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,-.5,0],[.5,.5,0],[-.5,.5,0]].flatMap(p=>[...p,0,0,1,1,1,1]));
 function target(w=256,h=256){const t=gl.createTexture(),f=gl.createFramebuffer(),d=gl.createRenderbuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Portal framebuffer incomplete');gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);return {t,f,d,w,h}}
 let currentTarget=null,gb=null;
 function bindTarget(t){currentTarget=t;gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,t?.f||null)}
 function aperture(t,p,pick=0){if(!pick){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u.portalImage,0);gl.uniform2fv(u.portalClip,t.clip||[1,1])}const a=(p.angle||0)*Math.PI/180,offset=p.offset??.035;draw(plane,{x:p.x+offset*Math.sin(a),y:p.y,z:p.z+offset*Math.cos(a),angle:p.angle||0,size:[p.width,p.height,1]},pick?0:4,pick);gl.bindTexture(gl.TEXTURE_2D,null)}
 function releaseTarget(t){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f);gl.deleteRenderbuffer(t.d)}
 function project(x,y,z){const c=camera,d=[x,y,z].map((v,i)=>v-c.center[i]);const depth=-dot(d,c.toward);if(c.perspective&&depth<=.05)return [-10,-10];const k=c.perspective?c.focal/depth:1/c.scale;return [.5+dot(d,c.right)*k/(2*c.aspect),.5-dot(d,c.up)*k/2]}
 let camera=null,calls=0,tris=0;
 function resize(){const r=Math.min(1.75,devicePixelRatio||1),w=Math.max(2,Math.round(canvas.clientWidth*r)),h=Math.max(2,Math.round(canvas.clientHeight*r));if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h}return[w,h]}
 function clear(w,h){gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.clearColor(.105,.128,.124,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);calls=tris=0}
 const colors={hearth:[[1.0,.80,.57],[.40,.43,.45]],day:[[.92,.98,1.0],[.48,.49,.50]],moon:[[.48,.69,.98],[.21,.28,.39]]};
 function view(x,y,w,h,cam,look='hearth',pick=false){if(currentTarget)currentTarget.clip=null;gl.viewport(x,y,w,h);gl.scissor(x,y,w,h);gl.clearColor(pick?0:.105,pick?0:.128,pick?0:.124,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);
 gl.uniform1f(u.asymmetric,0);gl.uniform1f(u.clipEnabled,0);
 const toward=cam.basis?.toward||[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)],right=cam.basis?.right||[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],up=cam.basis?.up||unit(cross(toward,right));
 camera={center:cam.center,right,up,toward,scale:cam.scale,aspect:w/h,perspective:cam.projection==='perspective',focal:1/Math.tan((cam.fov||65)*Math.PI/360)};gl.uniform1f(u.perspective,camera.perspective?1:0);gl.uniform1f(u.focal,camera.focal);for(const k of ['center','right','up','toward'])gl.uniform3fv(u[k],camera[k]);gl.uniform1f(u.viewScale,cam.scale);gl.uniform1f(u.aspect,w/h);const c=colors[look]||colors.hearth;gl.uniform3fv(u.lightTint,c[0]);gl.uniform3fv(u.ambient,c[1]);gl.uniform1f(u.picking,pick?1:0);
 }
 function offAxisView(x,y,w,h,f,look='day'){gl.enable(gl.SCISSOR_TEST);view(x,y,w,h,{center:f.eye,yaw:0,pitch:0,scale:1,projection:'perspective'},look);const right=f.rightAxis.map(v=>-v),toward=f.forward.map(v=>-v),up=f.up;for(const [k,v] of Object.entries({right,toward,up}))gl.uniform3fv(u[k],v);camera={...camera,right,toward,up};const l=-f.right,r=-f.left,b=f.bottom,t=f.top;gl.uniform4f(u.offAxis,2*f.near/(r-l),2*f.near/(t-b),-(r+l)/(r-l),-(t+b)/(t-b));gl.uniform2f(u.offAxisDepth,(f.far+f.near)/(f.far-f.near),-2*f.far*f.near/(f.far-f.near));gl.uniform1f(u.asymmetric,1);gl.uniform4f(u.exitClip,...f.clipPlane.normal,dot(f.clipPlane.normal,f.clipPlane.origin));gl.uniform1f(u.clipEnabled,1);if(currentTarget)currentTarget.clip=f.clip||null;}
 function draw(m,o={},mode=0,id=0){const angle=(o.angle||0)*Math.PI/180,scale=o.size||[o.scale||1,o.scale||1,o.scale||1];gl.uniform4f(u.instance,o.x||0,o.z||0,Math.cos(angle),Math.sin(angle));gl.uniform3fv(u.scale,scale);gl.uniform1f(u.yOffset,o.y||0);gl.uniform1f(u.mode,mode);gl.uniform1f(u.rigid,o.q?1:0);gl.uniform4fv(u.orientation,o.q||[0,0,0,1]);gl.uniform3fv(u.pivot,o.pivot||[0,0,0]);gl.uniform3f(u.pickColor,(id&255)/255,((id>>8)&255)/255,((id>>16)&255)/255);
 gl.bindBuffer(gl.ARRAY_BUFFER,m.b);at.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
 if(mode>=2&&mode<4){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}if(surfaceOK&&m.profiles&&mode===0&&!id){gl.uniform1f(u.useSurface,1);gl.uniform3fv(u.lightDir,[-.55,.79,.54]);for(const k of ['colorOn','reliefOn','lightOn'])gl.uniform1f(u[k],1);for(const k of ['floorMode','clay'])gl.uniform1f(u[k],0);for(const run of m.runs){const q=m.profiles[run.region];if(!q){gl.uniform1f(u.useSurface,0)}else{gl.uniform1f(u.useSurface,1);gl.uniform3fv(u.baseColor,[q.red,q.green,q.blue]);gl.uniform4fv(u.detail,[q.grain,q.grainScale,q.strata,q.layerScale]);gl.uniform4fv(u.structure,[q.fractures,q.veins,q.relief,q.roughness]);gl.uniform4fv(u.finish,[q.moss,q.mossScale,q.weathering,0])}gl.drawArrays(gl.TRIANGLES,run.start,run.count)}gl.uniform1f(u.useSurface,0)}else{gl.uniform1f(u.useSurface,0);gl.drawArrays(gl.TRIANGLES,0,m.n)}if(mode>=2&&mode<4){gl.depthMask(true);gl.disable(gl.BLEND)}calls++;tris+=m.n/3}
 function shadow(m,o,selected=false){const b=m.bounds,s=o.scale||1,rx=Math.max(.1,(b[0][1]-b[0][0])*s*.70),rz=Math.max(.1,(b[2][1]-b[2][0])*s*.70);draw(disk,{...o,q:null,pivot:null,y:.005,size:[rx,1,rz]},2);if(selected)draw(disk,{...o,q:null,pivot:null,y:.009,size:[rx*1.15,1,rz*1.15]},3)}
 function ground(px,py){if(!camera)return null;const c=camera,a=(px*2-1)*c.scale*c.aspect,b=(1-py*2)*c.scale;const p=c.perspective?c.center:c.center.map((v,i)=>v+a*c.right[i]+b*c.up[i]),ray=c.perspective?c.toward.map((v,i)=>-v+(a/c.scale*c.right[i]+b/c.scale*c.up[i])/c.focal):c.toward;if(Math.abs(ray[1])<1e-6)return null;const t=-p[1]/ray[1];if(c.perspective&&t<0)return null;return [p[0]+t*ray[0],p[2]+t*ray[2]]}
 function read(px,py){const v=new Uint8Array(4);gl.readPixels(Math.max(0,Math.min(canvas.width-1,Math.floor(px*canvas.width))),Math.max(0,Math.min(canvas.height-1,Math.floor((1-py)*canvas.height))),1,1,gl.RGBA,gl.UNSIGNED_BYTE,v);return v[0]+256*v[1]+65536*v[2]}
 function opticalProgram(v,f){const q=gl.createProgram();gl.attachShader(q,shader(gl.VERTEX_SHADER,v));gl.attachShader(q,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(q);if(!gl.getProgramParameter(q,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(q));return q}
 let optics=null;function initOptics(){const post2=(()=>{const post=opticalProgram(`
 attribute vec2 vertex;varying vec2 uv;
 void main(){uv=vertex*.5+.5;gl_Position=vec4(vertex,0.,1.);}
`,`
#ifdef GL_FRAGMENT_PRECISION_HIGH
 precision highp float;
#else
 precision mediump float;
#endif
 varying vec2 uv;uniform sampler2D albedo,geometry;uniform vec2 resolution;uniform vec3 light,viewDir;
 uniform float ambient,key,warmth,saturation,contrast,bands,ink,edgeWidth,dither,pixel,fog,fogWarm,exposure;
 uniform float woodcut,wash,glass,spectral,dots,charcoal,markSize,grain,paper,bleed,glow,hueShift;
 vec3 tint(float v){return vec3(1.+v*.20,1.+v*.035,1.-v*.26);}
 float lum(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
 float hash(vec2 p){p=mod(p,97.);return fract(sin(dot(p,vec2(12.9898,78.233)))*4375.5453);}
 float smoothNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
 vec3 palette(float h){return .52+.48*cos(6.28318*(h+vec3(0.,.67,.33)));}
 float edge(vec4 a,vec4 b){float boundary=step(.998,max(a.a,b.a))*(1.-step(.998,min(a.a,b.a)));float distanceEdge=smoothstep(.009,.033,abs(a.a-b.a));float normalEdge=smoothstep(.12,.63,1.-dot(normalize(a.rgb*2.-1.),normalize(b.rgb*2.-1.)));return max(boundary,max(distanceEdge,normalEdge*.8));}
 float ordered(vec2 p){vec2 q=mod(p,4.);float a=mod(q.x+q.y*2.,4.);float b=mod(floor(q.x*.5)+floor(q.y*.5)*2.,4.);return (a*4.+b+.5)/16.-.5;}
 vec3 lit(vec3 base,vec3 n,float dep,vec3 sky){float shade=ambient+key*max(0.,dot(n,light));if(bands>1.5)shade=floor(shade*bands+.5)/bands;vec3 c=base*(ambient*tint(-warmth*.56)+max(0.,shade-ambient)*tint(warmth));c=mix(vec3(lum(c)),c,saturation);c=((c-.5)*contrast+.5)*exposure;return mix(c,sky,fog*smoothstep(.09,.63,dep));}
 void main(){
 vec2 px=uv*resolution;
 vec2 p=(floor(px/pixel)+.5)*pixel/resolution;p=clamp(p,vec2(.5)/resolution,1.-vec2(.5)/resolution);
 vec4 g=texture2D(geometry,p);vec3 base=texture2D(albedo,p).rgb;
 vec3 n=normalize(g.rgb*2.-1.);
 float mask=1.-step(.998,g.a),dir=max(0.,dot(n,light));
 float depthFog=smoothstep(.09,.63,g.a)*fog;
 vec3 sky=mix(vec3(.27,.38,.46),vec3(.72,.73,.64),.5+fogWarm*.5);sky*=.63+ambient*.5;
 vec3 color=sky*(.86+.18*uv.y);
 vec3 shaded=clamp(lit(base,n,g.a,sky),0.,1.);float e=0.;
 if(mask>.5){color=shaded;
 if(bands>1.5){float steps=bands+3.;color=floor(max(color,0.)*steps+ordered(floor(p*resolution/pixel))*dither+.5)/steps;}
 else color+=ordered(floor(p*resolution/pixel))*dither*.065;
 vec2 o=vec2(edgeWidth*max(1.,pixel*.7))/resolution;
 e=max(max(edge(g,texture2D(geometry,p+vec2(o.x,0.))),edge(g,texture2D(geometry,p-vec2(o.x,0.)))),max(edge(g,texture2D(geometry,p+vec2(0.,o.y))),edge(g,texture2D(geometry,p-vec2(0.,o.y)))));
 color=mix(color,vec3(.035,.047,.049)*tint(warmth),clamp(e*ink,0.,.96));}
 // Neutral renderer + composable optical operators. Each style receives exactly the same G-buffer.
 vec3 sum=vec3(0.);float weights=0.;
 float grit=hash(floor(px))-.5;float tone=clamp(lum(base)*.78+dir*.39+ambient*.28,0.,1.);
 vec3 paperColor=mix(vec3(.84,.83,.78),vec3(.98,.95,.85),paper);
 paperColor+=grit*grain*.06;
 if(woodcut>.001){
  vec3 c=paperColor; if(mask>.5){
   float a=fract((px.x+px.y*.73+smoothNoise(px/12.)*.7)/markSize);
   float b=fract((px.x-px.y*1.32)/max(2.,markSize*.88));
   float density=clamp((1.-tone)*.98,.05,.92);
   float h=1.-smoothstep(density*.57,density*.57+.14,a);
   float h2=(1.-smoothstep(density*.5,density*.5+.12,b))*smoothstep(.42,.74,density);
   float lines=max(max(h,h2),e*(.64+.36*ink));
   vec3 stain=mix(paperColor,paperColor*vec3(.81,.83,.73),.25+lum(base)*.25);
   c=mix(stain,vec3(.13,.095,.063)*tint(warmth),clamp(lines,0.,1.));
  }sum+=c*woodcut;weights+=woodcut;
 }
 if(wash>.001){
  // Wet pigment uses neighboring surface colors, including other faces; background is paper.
  vec2 o=(1.+bleed*4.)/resolution;
  float fleck=smoothNoise(px/9.),wet=smoothNoise(px/22.);
  vec2 shift=vec2(wet-.5,fleck-.5)*o*1.4;
  vec2 pp=p+shift;
  vec4 g0=texture2D(geometry,pp),g1=texture2D(geometry,pp+vec2(o.x,0.)),g2=texture2D(geometry,pp-vec2(o.x,0.)),g3=texture2D(geometry,pp+vec2(0.,o.y)),g4=texture2D(geometry,pp-vec2(0.,o.y));
  float m0=1.-step(.998,g0.a),m1=1.-step(.998,g1.a),m2=1.-step(.998,g2.a),m3=1.-step(.998,g3.a),m4=1.-step(.998,g4.a);
  vec3 b0=texture2D(albedo,pp).rgb,b1=texture2D(albedo,pp+vec2(o.x,0.)).rgb,b2=texture2D(albedo,pp-vec2(o.x,0.)).rgb,b3=texture2D(albedo,pp+vec2(0.,o.y)).rgb,b4=texture2D(albedo,pp-vec2(0.,o.y)).rgb;
  float total=m0*2.+m1+m2+m3+m4;
  vec3 avg=(b0*m0*2.+b1*m1+b2*m2+b3*m3+b4*m4)/max(total,.01);
  vec3 pigment=mix(base,avg,bleed*.78+(.15*(1.-mask)));
  pigment=lit(pigment,n,g.a,sky);pigment=clamp(pigment,0.,1.);
  float coverage=clamp(mask+(total/6.)*.52*bleed,0.,1.);
  float washStrength=(.55+.22*wet+.18*dir)*coverage;
  vec3 c=mix(paperColor,clamp(pigment*.93+vec3(.06,.065,.04),0.,1.),washStrength);
  c-=vec3(.085,.065,.04)*(e*.64+fleck*.28)*coverage*bleed;c+=grit*.10*grain*coverage;
  sum+=c*wash;weights+=wash;
 }
 if(glass>.001){
  vec3 c=mix(vec3(.055,.074,.092),vec3(.14,.20,.22),paper*.6)*(1.+.25*uv.y);
  if(mask>.5){
   vec3 chroma=mix(shaded,base/max(.18,max(base.r,max(base.g,base.b))),.46);
   vec3 facet=palette(hueShift+.20*n.x+.11*n.y+.13*n.z);
   chroma=mix(chroma,facet,.22+glow*.12);
   float brilliance=.35+.55*dir+.26*abs(dot(n,-viewDir));
   c=chroma*(.65+brilliance*glow);c+=vec3(.15,.12,.07)*pow(dir,5.)*glow;
   c=mix(c,vec3(.025,.032,.041),clamp(e*(.65+.35*ink),0.,.98));
   // Tiny internal color variation, no imported glass texture.
   c+=grit*.035*grain;
  }sum+=c*glass;weights+=glass;
 }
 if(spectral>.001){
  vec3 c=mix(vec3(.035,.051,.10),vec3(.12,.19,.25),fogWarm*.5+.5);
  if(mask>.5){
   float facing=clamp(abs(dot(n,-viewDir)),0.,1.),rim=pow(1.-facing,1.8);
   float phase=hueShift+n.x*.25+n.z*.22+n.y*.13+rim*.34+g.a*.3;
   c=palette(phase)*(.28+.57*dir+.22*facing)+palette(phase+.22)*rim*glow*.52;
   c=mix(c,shaded,.16);c=mix(c,vec3(.025,.035,.07),e*ink*.64);
   c=mix(c,vec3(.17,.20,.29),depthFog*.7);
  }sum+=c*spectral;weights+=spectral;
 }
 if(dots>.001){
  // A staggered lattice. Each dot samples the underlying albedo and normal at its center.
  vec2 cell=floor(px/markSize);vec2 pos=(cell+.5+vec2(hash(cell)-.5,hash(cell+13.)-.5)*.32*grain)*markSize;
  vec2 dp=clamp(pos/resolution,vec2(.5)/resolution,1.-vec2(.5)/resolution);
  vec4 dg=texture2D(geometry,dp);vec3 db=texture2D(albedo,dp).rgb;
  vec3 dn=normalize(dg.rgb*2.-1.);vec3 paint=clamp(lit(db,dn,dg.a,sky),0.,1.);
  float dm=1.-step(.998,dg.a);float radius=markSize*(.21+.29*(1.-lum(paint)));
  float circle=1.-smoothstep(radius-.45,radius+.45,length(px-pos));
  vec3 c=mix(paperColor,mix(paperColor,shaded,.25*mask),.64);
  c=mix(c,paint*.80+vec3(.035),circle*dm);
  c=mix(c,vec3(.20,.16,.11),e*ink*.32);
  sum+=c*dots;weights+=dots;
 }
 if(charcoal>.001){
  vec3 c=mix(vec3(.80,.80,.78),paperColor,paper*.7)+grit*.09*grain;
  if(mask>.5){
   float scratch=fract((px.x*.78-px.y+smoothNoise(px/3.)*1.8)/markSize);
   float smudge=smoothNoise(px/markSize)*.3+smoothNoise(px/(markSize*3.))*.35;
   float ash=clamp(tone*.92+smudge*.23+grit*.34*grain,.04,.97);
   ash-=smoothstep(.15,.70,1.-tone)*(1.-smoothstep(.14,.38,scratch))*.19;
   ash=mix(ash,.08,e*(.55+.4*ink));
   c=mix(vec3(.085,.083,.08),c,ash);
  }sum+=c*charcoal;weights+=charcoal;
 }
 if(weights>0.)color=(color*max(0.,1.-weights)+sum)/max(1.,weights);
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
 }
`);
return post})();
const post1=(()=>{const post=opticalProgram(`
 attribute vec2 vertex;varying vec2 uv;
 void main(){uv=vertex*.5+.5;gl_Position=vec4(vertex,0.,1.);}
`,`
 precision mediump float;
 varying vec2 uv;uniform sampler2D albedo,geometry;uniform vec2 resolution;uniform vec3 light;
 uniform float ambient,key,warmth,saturation,contrast,bands,ink,edgeWidth,dither,pixel,fog,fogWarm,exposure;
 vec3 tint(float v){return vec3(1.+v*.20,1.+v*.035,1.-v*.26);}
 float edge(vec4 a,vec4 b){float boundary=step(.998,max(a.a,b.a))*(1.-step(.998,min(a.a,b.a)));float distanceEdge=smoothstep(.009,.033,abs(a.a-b.a));float normalEdge=smoothstep(.12,.63,1.-dot(normalize(a.rgb*2.-1.),normalize(b.rgb*2.-1.)));return max(boundary,max(distanceEdge,normalEdge*.8));}
 float ordered(vec2 p){vec2 q=mod(p,4.);float a=mod(q.x+q.y*2.,4.);float b=mod(floor(q.x*.5)+floor(q.y*.5)*2.,4.);return (a*4.+b+.5)/16.-.5;}
 void main(){
 vec2 p=(floor(uv*resolution/pixel)+.5)*pixel/resolution; p=clamp(p,vec2(.5)/resolution,1.-vec2(.5)/resolution);
 vec4 g=texture2D(geometry,p);vec3 base=texture2D(albedo,p).rgb;
 vec3 sky=mix(vec3(.27,.38,.46),vec3(.72,.73,.64),.5+fogWarm*.5);sky*=.63+ambient*.5;
 vec3 color=sky*(.86+.18*uv.y);float e=0.;
 if(g.a<.998){
 vec3 n=normalize(g.rgb*2.-1.);float direct=max(0.,dot(n,light));float shade=ambient+key*direct;
 if(bands>1.5)shade=floor(shade*bands+.5)/bands;
 vec3 shadow=tint(-warmth*.56),sun=tint(warmth);color=base*(ambient*shadow+max(0.,shade-ambient)*sun);
 float l=dot(color,vec3(.2126,.7152,.0722));color=mix(vec3(l),color,saturation);color=(color-.5)*contrast+.5;color*=exposure;
 color=mix(color,sky,fog*smoothstep(.09,.63,g.a));
 if(bands>1.5){float steps=bands+3.;color=floor(max(color,0.)*steps+ordered(floor(p*resolution/pixel))*dither+.5)/steps;}
 else color+=ordered(floor(p*resolution/pixel))*dither*.065;
 vec2 o=vec2(edgeWidth*max(1.,pixel*.7))/resolution;
 e=max(max(edge(g,texture2D(geometry,p+vec2(o.x,0.))),edge(g,texture2D(geometry,p-vec2(o.x,0.)))),max(edge(g,texture2D(geometry,p+vec2(0.,o.y))),edge(g,texture2D(geometry,p-vec2(0.,o.y)))));
 color=mix(color,vec3(.035,.047,.049)*tint(warmth),clamp(e*ink,0.,.96));
 }
 gl_FragColor=vec4(clamp(color,0.,1.),1.);
 }`);
return post})();
const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);return {post1,post2,quad}}
 function perceive(record,w,h,cam,look,paint,frustum=null){if(!record?.profile)return;const q=record.profile,dest=currentTarget;optics??=initOptics();if(!gb||gb[0].w!==w||gb[0].h!==h){if(gb)gb.forEach(releaseTarget);gb=[target(w,h),target(w,h)]}
 try{for(let i=0;i<2;i++){bindTarget(gb[i]);if(frustum)offAxisView(0,0,w,h,frustum,look);else view(0,0,w,h,cam,look);gl.clearColor(0,0,0,i?1:0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.bufferPass,i+1);paint()}
 bindTarget(dest);const post=record.version==='perception-001'?optics.post1:optics.post2;gl.useProgram(post);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const loc=k=>gl.getUniformLocation(post,k);for(const a of at)gl.disableVertexAttribArray(a);const pa=gl.getAttribLocation(post,'vertex');gl.bindBuffer(gl.ARRAY_BUFFER,optics.quad);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,8,0);for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gb[i].t);gl.uniform1i(loc(i?'geometry':'albedo'),i)}gl.uniform2f(loc('resolution'),w,h);const a=q.azimuth*Math.PI/180,e=q.elevation*Math.PI/180;gl.uniform3f(loc('light'),Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));gl.uniform3fv(loc('viewDir'),camera.toward.map(x=>-x));for(const [k,v] of Object.entries(q))if(typeof v==='number')gl.uniform1f(loc(k),v);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(pa);
 }finally{bindTarget(dest);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.useProgram(program);gl.uniform1f(u.bufferPass,0);gl.enable(gl.DEPTH_TEST)}}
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
 return {gl,offAxisView,perceive,parse,resize,clear,view,draw,shadow,ground,read,finish,target,bindTarget,aperture,project,releaseTarget,overlay,release:m=>gl.deleteBuffer(m.b)}
}
root.PortalRender={Renderer,roomModels};
})(globalThis);

