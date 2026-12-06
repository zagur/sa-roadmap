import {useCallback,useEffect,useRef,useState,type Dispatch,type SetStateAction} from 'react';
import {empty,mergeStudy,readStudy,saveStudy,type StudyState} from './studyState';
import {splitLessonChildren} from './material';

type Field='done'|'bookmarks'|'homeworkDone'|'reviewAt'|'personalTemplateUrl'|'lastId'|'cardReview'|'cardRound';
type Value=boolean|string|null;
type Operation={opId:string;field:Field;itemId:string;value:Value};
type RecordValue={field:Field;itemId:string;value:Value};
type SyncStatus='connecting'|'cloud'|'local'|'error'|'conflict';
const queueKey='sa-sync-queue-v1';
const linkedKey='sa-sync-linked-v1';
const syncKeyStorage='sa-sync-key-v1';
const requestHeaders=()=>({'x-sa-sync-key':localStorage.getItem(syncKeyStorage)||''});
const listFields=['done','bookmarks','homeworkDone'] as const;
const recordFields=['reviewAt','cardReview'] as const;
const scalarFields=['personalTemplateUrl','lastId','cardRound'] as const;
const operation=(field:Field,itemId:string,value:Value):Operation=>({opId:crypto.randomUUID(),field,itemId,value});

function readQueue():Operation[]{
 try{const value=JSON.parse(localStorage.getItem(queueKey)||'[]');return Array.isArray(value)?value:[]}catch{return []}
}
function writeQueue(queue:Operation[]){localStorage.setItem(queueKey,JSON.stringify(queue))}
function changes(before:StudyState,after:StudyState):Operation[]{
 const result:Operation[]=[];
 for(const field of listFields){
  const old=new Set(before[field]),now=new Set(after[field]);
  for(const id of new Set([...old,...now]))if(old.has(id)!==now.has(id))result.push(operation(field,id,now.has(id)));
 }
 for(const field of recordFields){
  for(const id of new Set([...Object.keys(before[field]),...Object.keys(after[field])])){
   const old=before[field][id]||null,now=after[field][id]||null;
   if(old!==now)result.push(operation(field,id,now));
  }
 }
 for(const field of scalarFields)if(before[field]!==after[field])result.push(operation(field,'',after[field]));
 return result;
}
function applyOperation(state:StudyState,{field,itemId,value}:RecordValue):StudyState{
 if(listFields.some(name=>name===field)){
  const name=field as typeof listFields[number],items=new Set(state[name]);
  if(value===true)items.add(itemId);else items.delete(itemId);
  return {...state,[name]:[...items]};
 }
 if(field==='reviewAt'){
  const reviewAt={...state.reviewAt};
  if(typeof value==='string')reviewAt[itemId]=value;else delete reviewAt[itemId];
  return {...state,reviewAt};
 }
 if(field==='cardReview'){
  const cardReview={...state.cardReview};
  if(typeof value==='string')cardReview[itemId]=value;else delete cardReview[itemId];
  return {...state,cardReview};
 }
 if(field==='personalTemplateUrl')return {...state,personalTemplateUrl:typeof value==='string'?value:null};
 if(field==='lastId')return {...state,lastId:typeof value==='string'?value:null};
 if(field==='cardRound')return {...state,cardRound:typeof value==='string'?value:null};
 return state;
}
function fromRecords(base:StudyState,records:RecordValue[]):StudyState{
 let next:StudyState={...base,done:[],bookmarks:[],homeworkDone:[],reviewAt:{},cardReview:{},cardRound:null,personalTemplateUrl:null,lastId:null};
 for(const record of records)next=applyOperation(next,record);
 return next;
}
async function getRecords():Promise<RecordValue[]>{
 const response=await fetch('/api/progress',{credentials:'same-origin',cache:'no-store',headers:requestHeaders()});
 if(!response.ok)throw Object.assign(new Error('Cloud sync unavailable'),{status:response.status});
 const data=await response.json();
 if(!Array.isArray(data.records))throw new Error('Invalid cloud response');
 return data.records;
}
async function postOperations(ops:Operation[]){
 for(let offset=0;offset<ops.length;offset+=500){
  const batch=ops.slice(offset,offset+500);
  const response=await fetch('/api/progress',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json',...requestHeaders()},body:JSON.stringify({ops:batch})});
  if(!response.ok)throw Object.assign(new Error('Cloud save failed'),{status:response.status});
  const sent=new Set(batch.map(op=>op.opId));
  writeQueue(readQueue().filter(op=>!sent.has(op.opId)));
 }
}

export function useStudyStore():[StudyState,Dispatch<SetStateAction<StudyState>>,SyncStatus,()=>void,(choice:'cloud'|'merge')=>void,()=>void]{
 const initial=useRef<StudyState|null>(null);
 if(!initial.current)initial.current=readStudy();
 const [study,setRaw]=useState<StudyState>(initial.current!);
 const [status,setStatus]=useState<SyncStatus>('connecting');
 const current=useRef(study);
 const busy=useRef(false);
 const conflict=useRef<RecordValue[]|null>(null);
 const syncRef=useRef<()=>void>(()=>{});
 const update:Dispatch<SetStateAction<StudyState>>=useCallback((input:SetStateAction<StudyState>)=>{
  const before=current.current;
  const after=typeof input==='function'?(input as (value:StudyState)=>StudyState)(before):input;
  current.current=after;
  saveStudy(after);
  const ops=changes(before,after);
  if(ops.length)writeQueue([...readQueue(),...ops]);
  setRaw(after);
  if(ops.length)void syncRef.current();
 },[]);
 const sync=useCallback(async()=>{
  if(busy.current||conflict.current)return;
  if(!localStorage.getItem(syncKeyStorage)){setStatus('local');return}
  busy.current=true;
  try{
   let server=await getRecords();
   const migrations=[...splitLessonChildren].filter(([parent])=>server.some(record=>record.field==='done'&&record.itemId===parent&&record.value===true));
   if(migrations.length){
    await postOperations(migrations.flatMap(([parent,children])=>[operation('done',parent,false),...children.map(id=>operation('done',id,true))]));
    server=await getRecords();
   }
   let queue=readQueue();
   if(localStorage.getItem(linkedKey)!=='1'){
    const remote=fromRecords(empty(),server);
    const local=current.current;
    const hasLocal=local.done.length>0||local.bookmarks.length>0||local.homeworkDone.length>0||Object.keys(local.reviewAt).length>0||Object.keys(local.cardReview).length>0||Boolean(local.cardRound)||Boolean(local.personalTemplateUrl);
    if(server.length&&hasLocal&&changes(remote,local).some(op=>op.field!=='lastId')){
     conflict.current=server;
     setStatus('conflict');
     return;
    }
    if(!server.length){queue=[...queue,...changes(remote,local)];writeQueue(queue)}
   }
   if(queue.length)await postOperations(queue);
   const records=queue.length?await getRecords():server;
   const pending=readQueue();
   let next=fromRecords(current.current,records);
   for(const op of pending)next=applyOperation(next,op);
   current.current=next;
   saveStudy(next);
   setRaw(next);
   localStorage.setItem(linkedKey,'1');
   setStatus('cloud');
  }catch(error){
   setStatus((error as {status?:number}).status===403||(error as {status?:number}).status===503?'local':'error');
  }finally{busy.current=false}
 },[]);
 const resolveConflict=useCallback((choice:'cloud'|'merge')=>{
  const records=conflict.current;
  if(!records)return;
  conflict.current=null;
  const remote=fromRecords(empty(),records);
  if(choice==='cloud'){
   localStorage.setItem('sa-sync-precloud-backup-v1',JSON.stringify(current.current));
   current.current=fromRecords(current.current,records);
   saveStudy(current.current);
   setRaw(current.current);
   writeQueue([]);
   localStorage.setItem(linkedKey,'1');
   setStatus('cloud');
  }else{
   const combined=mergeStudy(remote,current.current);
   writeQueue([...readQueue(),...changes(remote,combined)]);
   localStorage.setItem(linkedKey,'1');
   setStatus('connecting');
   void sync();
  }
 },[sync]);
 useEffect(()=>{
  syncRef.current=()=>{void sync()};
  void sync();
  const onFocus=()=>{void sync()};
  window.addEventListener('focus',onFocus);
  const timer=window.setInterval(()=>{if(!document.hidden)void sync()},60000);
  return()=>{window.removeEventListener('focus',onFocus);window.clearInterval(timer)};
 },[sync]);
 const configureSyncKey=()=>{
  const key=window.prompt('Введи ключ синхронизации, указанный в SA_SYNC_KEY при публикации. Он сохранится только в этом браузере.');
  if(key===null)return;
  if(key.trim().length<24){window.alert('Ключ должен содержать не менее 24 символов.');return}
  localStorage.setItem(syncKeyStorage,key.trim());
  localStorage.removeItem(linkedKey);
  setStatus('connecting');
  void sync();
 };
 return [study,update,status,()=>{void sync()},resolveConflict,configureSyncKey];
}
