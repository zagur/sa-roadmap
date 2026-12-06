const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const fields=new Set(['done','bookmarks','homeworkDone','reviewAt','cardReview','cardRound','personalTemplateUrl','lastId']);
const validValue=(field,value)=>{
 if(['done','bookmarks','homeworkDone'].includes(field))return typeof value==='boolean';
 if(field==='reviewAt')return value===null||typeof value==='string'&&value.length<50&&!Number.isNaN(Date.parse(value));
 if(field==='cardReview')return value===null||typeof value==='string'&&value.length<2000;
 if(field==='cardRound')return value===null||typeof value==='string'&&value.length<20000;
 if(field==='lastId')return value===null||typeof value==='string'&&/^h\.[a-z0-9]+$/.test(value);
 if(field==='personalTemplateUrl'){
  if(value===null)return true;
  if(typeof value!=='string'||value.length>500)return false;
  try{const url=new URL(value);return url.protocol==='https:'&&url.hostname==='docs.google.com'&&/^\/document\/d\/[a-zA-Z0-9_-]{20,}\/edit$/.test(url.pathname)}catch{return false}
 }
 return false;
};
const validOp=(op)=>{
 if(!op||typeof op!=='object'||typeof op.opId!=='string'||!/^[0-9a-f-]{36}$/i.test(op.opId)||!fields.has(op.field)||!validValue(op.field,op.value))return false;
 if(op.field==='homeworkDone')return typeof op.itemId==='string'&&/^hw-[a-z0-9-]+$/.test(op.itemId)&&op.itemId.length<=100;
 if(op.field==='cardReview')return typeof op.itemId==='string'&&/^[a-z0-9-]{3,80}$/.test(op.itemId);
 if(['done','bookmarks','reviewAt'].includes(op.field))return typeof op.itemId==='string'&&/^h\.[a-z0-9]+$/.test(op.itemId)&&op.itemId.length<=100;
 return op.itemId==='';
};
async function validSyncKey(request,env){
 const key=request.headers.get('x-sa-sync-key');
 const expected=env.SA_SYNC_KEY_HASH;
 if(!key||key.length<24||key.length>256||!expected||!/^[a-f0-9]{64}$/.test(expected))return false;
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
 const actual=new Uint8Array(digest);
 const stored=Uint8Array.from(expected.match(/../g),part=>parseInt(part,16));
 let difference=0;
 for(let i=0;i<32;i++)difference|=actual[i]^stored[i];
 return difference===0;
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname.startsWith('/api/')&&url.pathname!=='/api/progress')return json({error:'Not found'},404);
  if(url.pathname!=='/api/progress')return env.ASSETS.fetch(request);
  if(request.method!=='GET'&&request.method!=='POST')return json({error:'Method not allowed'},405);
  if(!await validSyncKey(request,env))return json({error:'Sync key required'},403);
  const owner='personal';
  const db=env.DB;
  if(!db)return json({error:'D1 is not configured'},503);
  try{
   if(request.method==='GET'){
    const result=await db.prepare('SELECT field,item_id,value FROM progress_events AS e WHERE owner=?1 AND seq=(SELECT MAX(seq) FROM progress_events WHERE owner=?1 AND field=e.field AND item_id=e.item_id)').bind(owner).all();
    return json({records:result.results.map(row=>({field:row.field,itemId:row.item_id,value:JSON.parse(row.value)}))});
   }
   if(request.headers.get('origin')!==url.origin)return json({error:'Invalid origin'},403);
   if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
   const bodyText=await request.text();
   if(bodyText.length>100000)return json({error:'Request too large'},413);
   const body=JSON.parse(bodyText);
   if(!Array.isArray(body.ops)||body.ops.length<1||body.ops.length>500||!body.ops.every(validOp))return json({error:'Invalid operations'},400);
   await db.batch(body.ops.map(op=>db.prepare('INSERT OR IGNORE INTO progress_events (owner,op_id,field,item_id,value) VALUES (?1,?2,?3,?4,?5)').bind(owner,op.opId,op.field,op.itemId,JSON.stringify(op.value))));
   return json({saved:body.ops.length});
  }catch{return json({error:'Progress storage unavailable'},500)}
 }
};
