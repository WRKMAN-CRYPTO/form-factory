import '../../modules/kernels/surface-shader-001.js';
export function createSurface(registry,artifact=null){
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});
 if(!gl||!gl.getExtension('OES_standard_derivatives'))throw Error('Surface WebGL unavailable');
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 function program(v,f){const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,v));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
const post2=(()=>{const post=program(`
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
const post1=(()=>{const post=program(`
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
let post=post2;
let P,pu,pa; function useProfile(version){post=version==='perception-001'?post1:post2;P=version==='perception-001'?globalThis.Perception001:globalThis.Perception002;pu=Object.fromEntries(['albedo','geometry','resolution','light','viewDir',...Object.keys(P.ranges)].map(k=>[k,gl.getUniformLocation(post,k)]));pa=gl.getAttribLocation(post,'vertex');}

let gb=null;const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
function allocate(w,h){if(gb?.w===w&&gb?.h===h)return;if(gb){gb.tex.forEach(t=>gl.deleteTexture(t));gl.deleteFramebuffer(gb.fbo);gl.deleteRenderbuffer(gb.depth)}const fbo=gl.createFramebuffer(),depth=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);const tex=[0,1].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t});gb={w,h,fbo,depth,tex};gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,SurfaceShader.VERTEX));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,SurfaceShader.FRAGMENT.replace('uniform float floorMode','uniform float bufferPass;\nuniform float floorMode').replace('float rough=mix','if(bufferPass>1.5){gl_FragColor=vec4(n*.5+.5,clamp(gl_FragCoord.z*.5+.15,0.,.98));return;}if(bufferPass>.5){gl_FragColor=vec4(col,1.);return;}float rough=mix').replace('uniform float floorMode','uniform float perceptionOn,ambientP,keyP,warmthP,saturationP,contrastP,exposureP;\nuniform float floorMode').replace('gl_FragColor=vec4(clamp(outColor,0.,1.),1.);',`if(perceptionOn>.5){vec3 tint=vec3(1.+warmthP*.20,1.+warmthP*.035,1.-warmthP*.26);outColor=col*(ambientP*vec3(1.-warmthP*.112,1.-warmthP*.0196,1.+warmthP*.1456)+keyP*nl*tint)+spec*tint*keyP;outColor=mix(vec3(dot(outColor,vec3(.2126,.7152,.0722))),outColor,saturationP);outColor=((outColor-.5)*contrastP+.5)*exposureP;}gl_FragColor=vec4(clamp(outColor,0.,1.),1.);`)));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const call=(c,...args)=>registry.invoke('rock','rock-genome-001',c,args),model=artifact||call('generate',call('founders','boulder')[0]);
 const v=[],f=[],regions=[];let region='default';for(const l of model.obj.split('\n')){const [op,...a]=l.trim().split(/\s+/);if(op==='v')v.push(a.map(Number));if(op==='usemtl')region=a[0]||'default';if(op==='f'){f.push(a.map(x=>parseInt(x)-1));regions.push(region)}}
 const norm=v=>{const m=Math.hypot(...v)||1;return v.map(x=>x/m)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((x,i)=>x-b[i]);
 const smooth=v.map(()=>[0,0,0]),ns=f.map(t=>{const [a,b,c]=t.map(i=>v[i]),n=cross(sub(b,a),sub(c,a));for(const i of t)for(let j=0;j<3;j++)smooth[i][j]+=n[j];return norm(n)});
 const data=f.flatMap((t,j)=>t.flatMap(i=>[...v[i],...norm(norm(smooth[i]).map((x,k)=>x*.64+ns[j][k]*.36))]));
 if(data.some(x=>!Number.isFinite(x)))throw Error('Invalid surface mesh');
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 const u=Object.fromEntries('right up toward center scale aspect baseColor lightDir detail structure finish floorMode clay colorOn reliefOn lightOn bufferPass perceptionOn ambientP keyP warmthP saturationP contrastP exposureP'.split(' ').map(n=>[n,gl.getUniformLocation(p,n)]));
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
 const qP=perception?.profile;gl.uniform1f(u.perceptionOn,qP?1:0);if(qP){const a=qP.azimuth*Math.PI/180,e=qP.elevation*Math.PI/180;gl.uniform3fv(u.lightDir,[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)]);for(const k of ['ambient','key','warmth','saturation','contrast','exposure'])gl.uniform1f(u[k+'P'],qP[k]);}const drawRuns=()=>{for(const run of runs){const q=Object.hasOwn(assignments,run.name)?assignments[run.name]:g;gl.uniform3fv(u.baseColor,[q.red,q.green,q.blue]);gl.uniform4fv(u.detail,[q.grain,q.grainScale,q.strata,q.layerScale]);gl.uniform4fv(u.structure,[q.fractures,q.veins,q.relief,q.roughness]);gl.uniform4fv(u.finish,[q.moss,q.mossScale,q.weathering,0]);gl.drawArrays(gl.TRIANGLES,run.start,run.count);}};if(qP){allocate(W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,gb.fbo);for(let i=0;i<2;i++){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gb.tex[i],0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Scene buffer incomplete');gl.clearColor(0,0,0,i?1:0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.bufferPass,i+1);drawRuns()}gl.bindFramebuffer(gl.FRAMEBUFFER,null);useProfile(perception.version);gl.useProgram(post);gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(pa);gl.vertexAttribPointer(pa,2,gl.FLOAT,false,8,0);for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gb.tex[i]);gl.uniform1i(i?pu.geometry:pu.albedo,i)}gl.uniform2f(pu.resolution,W,H);const a=qP.azimuth*Math.PI/180,e=qP.elevation*Math.PI/180;gl.uniform3f(pu.light,Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));gl.uniform3fv(pu.viewDir,t.map(x=>-x));for(const k of Object.keys(P.ranges))gl.uniform1f(pu[k],qP[k]);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(pa)}else{gl.uniform1f(u.bufferPass,0);drawRuns()}ctx.drawImage(cv,x+4,y+24,w-8,h-28);
 }
 return {paint,regions:[...new Set(regions)],triangles:f.length,dispose(){gl.deleteBuffer(b);gl.deleteProgram(p);gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}
