import {documentUrl} from './homework';
import {splitLessonChildren} from './material';
import {isSectionId,sectionId} from './sectionIds';

export type StudyState={
 version:3;
 done:string[];
 bookmarks:string[];
 notes:Record<string,string>;
 reviewAt:Record<string,string>;
 mastered:string[];
 practice:Record<string,string>;
 applied:string[];
 quizPassed:string[];
 quizRevision:2;
 lastId:string|null;
 personalTemplateUrl:string|null;
 homeworkDone:string[];
 homeworkLinks:Record<string,string>;
 cardReview:Record<string,string>;
 cardRound:string|null;
};
const key='sa-study-v3';
const canonicalId=(value:unknown)=>isSectionId(value)&&sectionId(value).startsWith('h.')?sectionId(value):null;
const ids=(value:unknown)=>Array.isArray(value)?[...new Set(value.map(canonicalId).filter((id):id is string=>Boolean(id)))]:[];
const readingIds=(value:unknown)=>{const done=new Set(ids(value));for(const [parent,children] of splitLessonChildren)if(done.delete(parent))children.forEach(id=>done.add(id));return [...done]};
const strings=(value:unknown)=>Object.fromEntries(Object.entries(value&&typeof value==='object'&&!Array.isArray(value)?value:{}).filter(([,text])=>typeof text==='string'&&text.length<=100000).flatMap(([id,text])=>{const canonical=canonicalId(id);return canonical?[[canonical,text]]:[]}));
const homeworkIds=(value:unknown)=>Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==='string'&&/^hw-[a-z0-9-]+$/.test(id)))]:[];
export function readStudy():StudyState{
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved?.version===3)return normalize(saved);
  const previous=JSON.parse(localStorage.getItem('sa-study-v2')||'null');
  if(previous?.version===2)return normalize(previous);
  const legacy=JSON.parse(localStorage.getItem('sa-progress')||'[]');
  return {...empty(),done:readingIds(legacy)};
 }catch{return empty()}
}
export const empty=():StudyState=>({version:3,done:[],bookmarks:[],notes:{},reviewAt:{},mastered:[],practice:{},applied:[],quizPassed:[],quizRevision:2,lastId:null,personalTemplateUrl:null,homeworkDone:[],homeworkLinks:{},cardReview:{},cardRound:null});
export function normalize(value:unknown):StudyState{
 if(!value||typeof value!=='object')throw new Error('Файл не содержит данные SA Roadmap');
 const data=value as Record<string,unknown>;
 if(data.version!==2&&data.version!==3)throw new Error('Неподдерживаемая версия файла прогресса');
 const links=data.homeworkLinks&&typeof data.homeworkLinks==='object'&&!Array.isArray(data.homeworkLinks)?data.homeworkLinks as Record<string,unknown>:{};
 return {version:3,done:readingIds(data.done),bookmarks:ids(data.bookmarks),notes:strings(data.notes),reviewAt:strings(data.reviewAt),mastered:ids(data.mastered),practice:strings(data.practice),applied:ids(data.applied),quizPassed:data.quizRevision===2?ids(data.quizPassed):[],quizRevision:2,lastId:canonicalId(data.lastId),personalTemplateUrl:typeof data.personalTemplateUrl==='string'?documentUrl(data.personalTemplateUrl):null,homeworkDone:homeworkIds(data.homeworkDone),homeworkLinks:Object.fromEntries(Object.entries(links).filter(([id,url])=>/^hw-[a-z0-9-]+$/.test(id)&&typeof url==='string').map(([id,url])=>[id,documentUrl(url as string)]).filter((entry):entry is [string,string]=>Boolean(entry[1]))),cardRound:typeof data.cardRound==='string'&&data.cardRound.length<20000?data.cardRound:null,cardReview:Object.fromEntries(Object.entries(data.cardReview&&typeof data.cardReview==='object'&&!Array.isArray(data.cardReview)?data.cardReview:{}).filter(([id,entry])=>/^[a-z0-9-]{3,80}$/.test(id)&&typeof entry==='string'&&entry.length<2000))};
}
const roundTime=(value:string|null)=>{try{return value?Date.parse(JSON.parse(value).updatedAt)||0:0}catch{return 0}};
export function mergeStudy(current:StudyState,imported:StudyState):StudyState{
 return {version:3,done:[...new Set([...current.done,...imported.done])],bookmarks:[...new Set([...current.bookmarks,...imported.bookmarks])],notes:{...imported.notes,...current.notes},reviewAt:{...imported.reviewAt,...current.reviewAt},mastered:[...new Set([...current.mastered,...imported.mastered])],practice:{...imported.practice,...current.practice},applied:[...new Set([...current.applied,...imported.applied])],quizPassed:[...new Set([...current.quizPassed,...imported.quizPassed])],quizRevision:2,lastId:current.lastId||imported.lastId,personalTemplateUrl:current.personalTemplateUrl||imported.personalTemplateUrl,homeworkDone:[...new Set([...current.homeworkDone,...imported.homeworkDone])],homeworkLinks:{...imported.homeworkLinks,...current.homeworkLinks},cardReview:{...imported.cardReview,...current.cardReview},cardRound:roundTime(current.cardRound)>=roundTime(imported.cardRound)?current.cardRound:imported.cardRound};
}
export function saveStudy(state:StudyState){localStorage.setItem(key,JSON.stringify(state))}
export function exportStudy(state:StudyState){
 const payload={...state,exportedAt:new Date().toISOString()};
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
 const anchor=document.createElement('a');anchor.href=url;anchor.download='sa-roadmap-progress.json';anchor.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export const afterDays=(days:number)=>new Date(Date.now()+days*86400000).toISOString();
