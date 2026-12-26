import {createHmac,randomBytes} from 'node:crypto';
import {authorize,equal,stationId} from './engine.js';

export const REMEMBER_SECONDS=30*24*60*60;
export const SESSION_SECONDS=12*60*60;
const roles=['operator','worker'];
const fail=(message,status=401)=>{throw Object.assign(new Error(message),{status})};
const roleOf=headers=>headers['x-factory-role'];
const cookieName=role=>'__Host-form_factory_'+role;
function signingKey(keys){
 if(!keys.operator||!keys.worker)fail('Device sign-in is unavailable',503);
 return createHmac('sha256',keys.operator).update('FORM device session v1\0').update(keys.worker).digest();
}
function sign(payload,keys){return createHmac('sha256',signingKey(keys)).update(payload).digest('base64url')}
function cookie(role,token,maxAge){
 return cookieName(role)+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Strict'+(maxAge===undefined?'':'; Max-Age='+maxAge);
}
function readCookie(headers,role){
 const raw=headers.cookie;
 if(typeof raw!=='string')return '';
 const matching=raw.split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName(role)+'='));
 return matching.length===1?matching[0].slice(cookieName(role).length+1):'';
}
function requireRole(headers){
 const role=roleOf(headers);
 if(!roles.includes(role))fail('Invalid device role',400);
 // Custom header and JSON prevent a cross-origin HTML form from sending this request.
 if(!/^application\/json(?:\s*;|$)/i.test(headers['content-type']||''))fail('JSON required',400);
 if(headers['sec-fetch-site']==='cross-site')fail('Same-origin request required',403);
 // Browser sends Origin on POST. Never accept it from a different origin.
 if(headers.origin&&headers.origin!=='https://'+headers.host&&
    !( /^localhost(?::\d+)?$|^127\.0\.0\.1(?::\d+)?$/.test(headers.host||'')&&headers.origin==='http://'+headers.host))
   fail('Same-origin request required',403);
 return role;
}
function fromCookie(headers,keys,now){
 const role=requireRole(headers),station=stationId(headers['x-station-key']);
 const token=readCookie(headers,role);
 if(!/^[A-Za-z0-9_-]{1,256}\.[A-Za-z0-9_-]{43}$/.test(token))fail('Device session missing or expired');
 const [payload,signature]=token.split('.');
 if(!equal(signature,sign(payload,keys)))fail('Device session invalid');
 let value;try{value=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'))}catch{fail('Device session invalid')}
 if(!Array.isArray(value)||value.length!==6)fail('Device session invalid');
 const [version,signedRole,signedStation,expiry,remember,nonce]=value;
 if(version!==1||signedRole!==role||signedStation!==station||!Number.isSafeInteger(expiry)||
    expiry<=now||typeof remember!=='boolean'||expiry>now+(remember?REMEMBER_SECONDS:SESSION_SECONDS)*1000||
    typeof nonce!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(nonce))fail('Device session missing or expired');
 return {actor:role==='operator'?{role}:{role,stationId:station},expiresAt:expiry,remember};
}
export function authorizeRequest(headers,keys,now=Date.now()){
 if(headers.authorization!==undefined){
  const actor=authorize(headers.authorization,keys,headers['x-station-key']);
  if(roleOf(headers)!==undefined&&requireRole(headers)!==actor.role)fail('Access code is for a different role');
  return actor;
 }
 return fromCookie(headers,keys,now).actor;
}
// Session commands terminate before opening the database; never return the token or access code in JSON.
export function deviceCommand(headers,keys,command,now=Date.now()){
 if(!['connectDevice','sessionStatus','disconnectDevice'].includes(command?.type))return null;
 const role=requireRole(headers);
 if(command.type==='disconnectDevice')return {cookie:cookie(role,'',0),data:{connected:false}};
 if(command.type==='sessionStatus'){
  const session=fromCookie(headers,keys,now);
  return {data:{connected:true,role,remember:session.remember,expiresAt:session.expiresAt}};
 }
 const actor=authorize(headers.authorization,keys,headers['x-station-key']);
 if(actor.role!==role)fail('Access code is for a different role');
 if(typeof command.remember!=='boolean')fail('Remember preference required',400);
 const station=stationId(headers['x-station-key']),remember=command.remember;
 const seconds=remember?REMEMBER_SECONDS:SESSION_SECONDS,expiry=now+seconds*1000;
 const payload=Buffer.from(JSON.stringify([1,role,station,expiry,remember,randomBytes(16).toString('base64url')])).toString('base64url');
 return {cookie:cookie(role,payload+'.'+sign(payload,keys),remember?seconds:undefined),data:{connected:true,role,remember,expiresAt:expiry}};
}
