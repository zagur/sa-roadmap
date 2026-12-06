export type Grade='again'|'hard'|'good'|'easy';
export type CardRound={version:1;number:number;queue:string[];answered:string[];seen:string[];grades:Record<string,Grade>;updatedAt:string};

const shuffled=(items:string[])=>{
 const result=[...items];
 for(let index=result.length-1;index>0;index--){const other=Math.floor(Math.random()*(index+1));[result[index],result[other]]=[result[other],result[index]]}
 return result;
};
const unique=(value:unknown,valid:Set<string>)=>Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&valid.has(id)))]:[];
const changed=(round:CardRound):CardRound=>({...round,updatedAt:new Date().toISOString()});

export function newRound(bank:string[],previous:CardRound|null=null):CardRound{
 return {version:1,number:(previous?.number||0)+1,queue:shuffled(bank),answered:[],seen:[],grades:{},updatedAt:new Date().toISOString()};
}

export function readRound(value:string|null,bank:string[]):CardRound|null{
 if(!value)return null;
 try{
  const raw=JSON.parse(value),valid=new Set(bank);
  if(raw.version!==1||!Number.isInteger(raw.number)||raw.number<1)return null;
  const queue=unique(raw.queue,valid),queued=new Set(queue);
  const answered=unique(raw.answered,valid).filter(id=>!queued.has(id));
  const known=new Set([...queue,...answered]);
  const added=bank.filter(id=>!known.has(id));
  const seen=unique(raw.seen,valid);
  const grades=Object.fromEntries(Object.entries(raw.grades&&typeof raw.grades==='object'?raw.grades:{}).filter(([id,grade])=>valid.has(id)&&['again','hard','good','easy'].includes(String(grade)))) as Record<string,Grade>;
  return {version:1,number:raw.number,queue:[...queue,...added],answered,seen,grades,updatedAt:typeof raw.updatedAt==='string'?raw.updatedAt:new Date(0).toISOString()};
 }catch{return null}
}

export function deferCard(round:CardRound,id:string,nextId?:string):CardRound{
 if(!round.queue.includes(id))return round;
 const rest=round.queue.filter(item=>item!==id);
 if(nextId&&rest.includes(nextId)){rest.splice(rest.indexOf(nextId),1);rest.unshift(nextId)}
 return changed({...round,queue:[...rest,id],seen:[...new Set([...round.seen,id])]});
}

export function answerCard(round:CardRound,id:string,grade:Grade):CardRound{
 if(!round.queue.includes(id))return round;
 if(grade==='again')return {...deferCard(round,id),grades:{...round.grades,[id]:grade}};
 return changed({...round,queue:round.queue.filter(item=>item!==id),answered:[...round.answered,id],seen:[...new Set([...round.seen,id])],grades:{...round.grades,[id]:grade}});
}
