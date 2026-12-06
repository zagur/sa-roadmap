import links from './topicLinks.json';
import {sectionId} from './sectionIds';

export type Section={id:string;title:string;html:string;text:string;subheadings:string[];kind:'lesson'|'reference'|'empty'};
// Введение, справочные страницы и черновик остаются доступными для чтения.
// Они не являются самостоятельными навыками и не влияют на освоение карты.
const referenceIds=new Set([...['s0','s1','s2','s3','s4','s5','s6','s24','s59','s70','s128','s136','s169','s201','s202'].map(sectionId),'h.r3vp9u22vg77']);
export type TopicLink={id:string;heading:string};
export const topicLinks=Object.fromEntries(Object.entries(links).map(([name,items])=>[name,items.map(item=>({...item,id:sectionId(item.id)}))])) as Record<string,TopicLink[]>;
const architectureId=sectionId('s136');
const architectureTopics:Record<string,string>={
 'Монолит':'h.3jltd2kw61bz',
 'MSA (Microservices, микросервисы)':'h.oox2g7ax9kch',
 'SOA (Service-Oriented Architecture)':'h.7yeq5hux5gs4',
 'Serverless':'h.pnpy4itway6k',
 'API Gateway':'h.4s1i11h7a2bt',
 'Методы распиливания монолита на микросервисы':'h.p4hewl1ae12r',
 'Оркестрация':'h.me3164xzpoxr',
 'Хореография':'h.njjbsxlhjgg4'
};
const architectureChildIds=Object.values(architectureTopics);
export const architectureChildren=architectureChildIds;
const sqlId=sectionId('s70');
const databaseId=sectionId('s169');
const sqlGroups=[
 {id:'h.i6dt4idc7bqf',title:'SELECT и фильтрация'},
 {id:'h.6hw80f60m7vf',title:'Группировка и HAVING'},
 {id:'h.rv9gmdy23cla',title:'Сортировка: ORDER BY'},
 {id:'h.ccljylv8zqsp',title:'Соединения таблиц: JOIN'},
 {id:'h.c2we0nspd1',title:'Агрегатные функции'}
];
const databaseGroups=[
 {id:'h.1eovy483z7bv',title:'Реляционная модель и реляционные БД'},
 {id:'h.vadqbwoxzott',title:'Нормализация и денормализация'},
 {id:'h.qzqyftdaszht',title:'Репликация, шардинг и партиционирование'},
 {id:'h.108w5j3snupj',title:'Индексы'},
 {id:'h.6cg6t92rkcmm',title:'Нереляционные БД'},
 {id:'h.vcl3wk5n4u9f',title:'OLTP, OLAP и DWH'},
 {id:'h.r3vp9u22vg77',title:'Вопросы про базы данных'}
];
export const sqlChildren=sqlGroups.map(group=>group.id);
export const databaseChildren=databaseGroups.map(group=>group.id);
export const splitLessonChildren=new Map([[sqlId,sqlChildren],[databaseId,databaseChildren.slice(0,-1)],[architectureId,architectureChildIds]]);
export const linkedSections=(topic:string)=>topic==='Все разделы'?null:new Set((topicLinks[topic]||[]).flatMap(link=>{
 if(link.id===sqlId){
  if(topic==='SQL')return [sqlId,...sqlChildren];
  if(topic==='Группировка и агрегаты')return [sqlChildren[1],sqlChildren[4]];
  if(topic==='JOIN')return [sqlChildren[3]];
  return [sqlChildren[0]];
 }
 if(link.id===databaseId){
  if(topic==='Базы данных')return [databaseId,...databaseChildren];
  if(topic==='Транзакции и нормализация')return [databaseChildren[0],databaseChildren[1]];
  if(topic==='Масштабирование БД')return [databaseChildren[2]];
  if(topic==='Нереляционные БД')return [databaseChildren[4]];
  return [databaseChildren[0]];
 }
 if(link.id!==architectureId)return [link.id];
 if(link.heading==='Виды архитектур'||topic==='Монолит и микросервисы')return [architectureId,...architectureChildIds];
 if(topic==='Оркестрация и хореография')return [architectureTopics['Оркестрация'],architectureTopics['Хореография']];
 return link.heading in architectureTopics?[architectureTopics[link.heading]]:[link.id];
}));
export const focusHeading=(topic:string,id:string)=>topicLinks[topic]?.find(link=>link.id===id)?.heading||'';

export function parseMaterial(html:string):Section[]{
 const doc=new DOMParser().parseFromString('<main>'+html+'</main>','text/html');
 doc.querySelectorAll('img').forEach(img=>{
  const src=img.getAttribute('src');
  if(src?.startsWith('./'))img.src='/materials/'+src.slice(2);
  img.loading='lazy';
  const label=img.alt.trim()||'Иллюстрация к теме';
  const caption=doc.createElement('button');caption.type='button';caption.className='image-open';caption.setAttribute('aria-label',`Открыть крупно: ${label}`);
  const title=doc.createElement('span');title.textContent=label;
  const action=doc.createElement('strong');action.textContent='Открыть крупно ↗';
  caption.append(title,action);(img.closest('a')||img).insertAdjacentElement('afterend',caption);
 });
 doc.querySelectorAll('a[href^="http"]').forEach(a=>{a.setAttribute('target','_blank');a.setAttribute('rel','noopener noreferrer')});
 doc.querySelectorAll('p').forEach(p=>{
  const text=p.textContent?.trim()||'';
  if(!text&&p.querySelectorAll('img').length===0)p.remove();
  else if(/^(важно|пример|определение|запомни|итог|ответ)\s*[:：]/i.test(text))p.classList.add('note-paragraph');
 });
 doc.querySelectorAll('table').forEach(table=>{
  const first=table.querySelector('tr');
  first?.querySelectorAll('td').forEach(td=>{const th=doc.createElement('th');th.scope='col';th.innerHTML=td.innerHTML;td.replaceWith(th)});
  const wrap=doc.createElement('div');wrap.className='table-scroll';wrap.tabIndex=0;
  wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Таблица с горизонтальной прокруткой');
  table.replaceWith(wrap);wrap.append(table);
 });
 const nodes=Array.from(doc.querySelectorAll('main h1,main h2,main h3,main h4'));
 const chapters:Section[]=[];let chapter:Section|null=null;
 nodes.forEach((h,i)=>{
  const title=(h.textContent||'').trim();let body='',bodyText='',node=h.nextSibling;
  while(node&&!(node.nodeType===1&&/^H[1-4]$/.test((node as Element).tagName))){
   body+=(node as Element).outerHTML||node.textContent||'';
   bodyText+=(node.textContent||'')+' ';
   node=node.nextSibling;
  }
  if((h.tagName==='H1'||h.tagName==='H2')&&title){
   if(chapter)chapters.push(chapter);
   const id=h.getAttribute('id');
   if(!id||!/^h\.[a-z0-9]+$/.test(id))throw new Error(`У темы «${title}» нет устойчивого ID`);
   chapter={id,title,html:body,text:bodyText,subheadings:[],kind:'empty'};
  }else if(chapter){
   if(title)chapter.subheadings.push(title);
   chapter.html+=(title?'<h3 id="'+(h.getAttribute('id')||'sub-'+i)+'">'+title+'</h3>':'')+body;
   chapter.text+=title+bodyText;
  }
 });
 if(chapter)chapters.push(chapter);
 const architecture=chapters.find(item=>item.id===architectureId);
 if(architecture){
  const container=doc.createElement('div');container.innerHTML=architecture.html;
  const split:Section[]=[];let active:Section=architecture;
  active.html='';active.text='';active.subheadings=[];
  for(const node of Array.from(container.childNodes)){
   if(node instanceof HTMLElement&&node.tagName==='H3'&&architectureChildIds.includes(node.id)){
    active={id:node.id,title:node.textContent?.trim()||'Подтема',html:'',text:'',subheadings:[],kind:'lesson'};
    split.push(active);
    continue;
   }
   active.html+=(node as Element).outerHTML||node.textContent||'';
   active.text+=(node.textContent||'')+' ';
   if(node instanceof HTMLElement&&node.tagName==='H3'&&node.textContent?.trim())active.subheadings.push(node.textContent.trim());
  }
  chapters.splice(chapters.indexOf(architecture)+1,0,...split);
 }
 for(const [parentId,groups] of [[sqlId,sqlGroups],[databaseId,databaseGroups]] as const){
  const parent=chapters.find(item=>item.id===parentId);
  if(!parent)continue;
  const container=doc.createElement('div');container.innerHTML=parent.html;
  const children:Section[]=[];let active:Section=parent;
  active.html='';active.text='';active.subheadings=[];
  for(const node of Array.from(container.childNodes)){
   const group=node instanceof HTMLElement&&node.tagName==='H3'?groups.find(item=>item.id===node.id):undefined;
   if(group){
    active={id:group.id,title:group.title,html:'',text:'',subheadings:[],kind:'lesson'};
    children.push(active);
    continue;
   }
   active.html+=(node as Element).outerHTML||node.textContent||'';
   active.text+=(node.textContent||'')+' ';
   if(node instanceof HTMLElement&&node.tagName==='H3'&&node.textContent?.trim())active.subheadings.push(node.textContent.trim());
  }
  chapters.splice(chapters.indexOf(parent)+1,0,...children);
 }
 for(const item of chapters){
  item.kind=!item.text.trim()&&!/<(img|table|svg)\b/i.test(item.html)?'empty':referenceIds.has(item.id)?'reference':'lesson';
 }
 return chapters;
}
