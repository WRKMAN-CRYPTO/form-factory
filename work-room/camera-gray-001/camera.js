export const presets={
 Isometric:{projection:'orthographic',yaw:.75,pitch:.62,distance:9,scale:4.8,eye:1.5,fov:65},
 'First person':{projection:'perspective',yaw:0,pitch:0,distance:0,scale:4.8,eye:1.55,fov:75},
 'Third person':{projection:'perspective',yaw:0,pitch:.25,distance:4,scale:4.8,eye:1.3,fov:65},
 Side:{projection:'orthographic',yaw:Math.PI/2,pitch:0,distance:9,scale:4.8,eye:1.2,fov:65},
 'Top down':{projection:'orthographic',yaw:0,pitch:Math.PI/2,distance:9,scale:4.8,eye:0,fov:65},
 Free:{projection:'perspective',yaw:.75,pitch:.45,distance:9,scale:4.8,eye:1,fov:65}
};
export function resolve(c,target){const t=[Math.sin(c.yaw)*Math.cos(c.pitch),Math.sin(c.pitch),Math.cos(c.yaw)*Math.cos(c.pitch)],center=[target[0],target[1]+c.eye,target[2]];return {...c,center:c.projection==='perspective'?center.map((v,i)=>v+t[i]*c.distance):center,near:.05,far:100}}
