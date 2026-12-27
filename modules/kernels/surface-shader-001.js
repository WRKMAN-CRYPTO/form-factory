// Reusable object-space procedural stone material. No texture assets or mesh displacement.
// GLSL ES 1.00; requires OES_standard_derivatives for surface-gradient normal perturbation.
(function(root){
const VERTEX=`
attribute vec3 pos,normal;
uniform vec3 right,up,toward,center;
uniform float scale,aspect;
varying vec3 vP,vN;
void main(){
 vec3 p=pos-center;
 gl_Position=vec4(dot(p,right)/(scale*aspect),dot(p,up)/scale,-dot(p,toward)/24.,1.);
 vP=pos;vN=normal;
}`;
const FRAGMENT=`
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 vP,vN;
uniform vec3 baseColor,lightDir,toward;
uniform vec4 detail,structure,finish;
uniform float floorMode,clay,colorOn,reliefOn,lightOn;
// Hash and smooth 3D value noise in model space; continuous across triangle boundaries.
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){return .55*noise(p)+.28*noise(p*2.03+7.)+.12*noise(p*4.07+13.)+.05*noise(p*8.11+19.);}
vec3 perturb(vec3 n,vec3 p,float h){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 r1=cross(dy,n),r2=cross(n,dx);
 float det=dot(dx,r1);
 vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
 return normalize(max(abs(det),.0000001)*n-grad);
}
void main(){
 vec3 p=vP,n=normalize(vN);
 if(floorMode>.5){
  float d=length(p.xz*vec2(.83,1.05));
  float contact=.26*exp(-d*d*1.7)+.10*exp(-d*d*.36);
  vec3 floorColor=mix(vec3(.125,.139,.153),vec3(.24,.254,.265),exp(-d*d*.07))-contact*.42;
  gl_FragColor=vec4(floorColor,1.);return;
 }
 float broad=fbm(p*2.4+5.);
 float fine=noise(p*detail.y);
 float grain=fbm(p*detail.y*.44);
 // Ridged fractures and warped bedding: both sampled from the same 3D field as color.
 float warp=fbm(p*3.1+23.);
 float bedding=sin((p.y+.19*p.x-.11*p.z+.19*warp)*detail.w*6.283185);
 float strata=smoothstep(-.65,.65,bedding)*detail.z;
 float crackField=abs(fbm(p*4.6+vec3(warp*2.,0.,0.))-.48);
 float fissure=(1.-smoothstep(.018,.064,crackField))*structure.x;
 float vein=(1.-smoothstep(.012,.052,abs(fbm(p*2.7+17.)-.52)))*structure.y;
 float weather=finish.z*(broad-.5);
 float moss=smoothstep(.45,.74,fbm(p*finish.y+31.)+.11*max(n.y,0.)+.22*finish.x)*finish.x;
 float micro=(grain-.5)*detail.x*.75+(fine-.5)*detail.x*.25;
 float height=(micro+.25*(strata-.5*detail.z)-.62*fissure+.17*vein+.15*weather+.17*moss)*structure.z;
 // Suppress subpixel bump detail in far/low-resolution views.
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float filterBump=1.-smoothstep(.025,.115,footprint);
 vec3 bump=perturb(n,p,height*filterBump);
 n=normalize(mix(n,bump,reliefOn*(1.-clay)));
 vec3 col=baseColor*(.85+.4*broad+micro*.86+strata*.15+weather*.35);
 col=mix(col,col*.36,fissure*.8);
 col=mix(col,vec3(.81,.82,.74),vein*.52);
 col=mix(col,vec3(.22,.31,.12)*(.65+grain*.85),moss);
 col=mix(vec3(.53,.52,.49),max(vec3(.035),col),colorOn*(1.-clay));
 float rough=mix(structure.w,.85,moss);rough=mix(.82,rough,1.-clay);
 vec3 l=normalize(lightDir),v=normalize(toward),h=normalize(l+v);
 float nl=max(0.,dot(n,l)),nh=max(0.,dot(n,h));
 float spec=pow(nh,mix(115.,4.,rough))*(1.-rough)*.66*nl;
 float ambient=.31+.12*max(n.y,0.);
 vec3 lit=col*(ambient+nl*.88)+vec3(1.,.94,.81)*spec;
 vec3 outColor=mix(col,lit,lightOn);
 gl_FragColor=vec4(clamp(outColor,0.,1.),1.);
}`;
const api={VERTEX,FRAGMENT};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SurfaceShader=api;
})(globalThis);
