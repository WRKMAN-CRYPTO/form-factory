import {neon} from '@neondatabase/serverless';
import {dispatch,seed} from '../network/core/engine.js';
import {authorizeRequest,deviceCommand} from '../network/core/device-session.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST required'});
 try{
  const keys={operator:process.env.FACTORY_OPERATOR_KEY,worker:process.env.FACTORY_WORKER_KEY};
  let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return res.status(400).json({error:'Invalid JSON'});}
  if(!body||Buffer.byteLength(JSON.stringify(body))>150000)return res.status(400).json({error:'Command too large'});
  const session=deviceCommand(req.headers,keys,body.command);
  if(session){if(session.cookie)res.setHeader('Set-Cookie',session.cookie);return res.json(session.data);}
  const actor=authorizeRequest(req.headers,keys);
  const sql=neon(process.env.DATABASE_URL);
  const store={
   async read(){
    let [row]=await sql`SELECT revision,state, floor(extract(epoch from clock_timestamp())*1000)::bigint AS now FROM factory_ledger WHERE id=1`;
    if(!row){await sql`INSERT INTO factory_ledger(id,state) VALUES(1,${JSON.stringify(seed())}::jsonb) ON CONFLICT DO NOTHING`;[row]=await sql`SELECT revision,state, floor(extract(epoch from clock_timestamp())*1000)::bigint AS now FROM factory_ledger WHERE id=1`;}
    return {...row,now:Number(row.now)};
   },
   async write(revision,state){const rows=await sql`UPDATE factory_ledger SET state=${JSON.stringify(state)}::jsonb,revision=revision+1,updated_at=now() WHERE id=1 AND revision=${revision} RETURNING revision`;return rows.length===1}
  };
  if(body.command?.type==='product'){
   if(actor.role!=='operator')return res.status(403).json({error:'Operator only'});
   const {state}=await store.read(),product=state.products.find(p=>p.id===body.command.id);
   return product?res.json({product}):res.status(404).json({error:'Product not found'});
  }
  if(actor.role==='worker'&&body.command?.type!=='snapshot'&&body.workerId!==body.command?.workerId)return res.status(403).json({error:'Worker mismatch'});
  return res.json(await dispatch(store,actor,body.command,body.workerId));
 }catch(e){
  const status=e.status||503;
  if(status===503){console.error('Factory coordinator storage failure');return res.status(status).json({error:'Coordinator unavailable; no automatic command replay'});}
  return res.status(status).json({error:e.message||'Request rejected'});
 }
}
