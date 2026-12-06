import links from './topicLinks.json';
import {sectionId} from './sectionIds';

export type Section={id:string;title:string;html:string;text:string;subheadings:string[];kind:'lesson'|'reference'|'empty'};
// Введение, справочные страницы и черновик остаются доступными для чтения.
// Они не являются самостоятельными навыками и не влияют на освоение карты.
const referenceIds=new Set(['s0','s1','s2','s3','s4','s5','s6','s24','s59','s128','s201','s202'].map(sectionId));
export type TopicLink={id:string;heading:string};
export const topicLinks=Object.fromEntries(Object.entries(links).map(([name,items])=>[name,items.map(item=>({...item,id:sectionId(item.id)}))])) as Record<string,TopicLink[]>;
export const linkedSections=(topic:string)=>topic==='Все разделы'?null:new Set((topicLinks[topic]||[]).map(link=>link.id));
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
   chapter.html+=(title?'<h3 id="sub-'+i+'">'+title+'</h3>':'')+body;
   chapter.text+=title+bodyText;
  }
 });
 if(chapter)chapters.push(chapter);
 for(const item of chapters){
  item.kind=!item.text.trim()&&!/<(img|table|svg)\b/i.test(item.html)?'empty':referenceIds.has(item.id)?'reference':'lesson';
 }
 return chapters;
}
