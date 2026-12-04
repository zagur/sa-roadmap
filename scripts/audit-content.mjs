import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {transformWithOxc} from 'vite';

const source=readFileSync(new URL('../src/catalog.ts',import.meta.url),'utf8');
const part=source.replaceAll('export ','');
const compiled=(await transformWithOxc(part,'topics.ts')).code;
const {topics}=vm.runInNewContext(compiled+';({topics})');
const html=readFileSync(new URL('../public/materials/content.html',import.meta.url),'utf8');
const headings=[...html.matchAll(/<h([1-4])[^>]*>(.*?)<\/h[1-4]>/gs)].map((m,i)=>({level:Number(m[1]),title:m[2].replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').trim(),id:i}));
const chapters=[];let chapter;
for(const h of headings){
 if(h.title&&h.level<=2){chapter={id:'s'+h.id,title:h.title,headings:[h.title]};chapters.push(chapter)}
 else if(chapter&&h.title)chapter.headings.push(h.title);
}
const all=topics.flatMap(t=>[t,...(t.children||[]).flatMap(c=>[c,...(c.children||[])])]);
const pinned=JSON.parse(readFileSync(new URL('../src/topicLinks.json',import.meta.url),'utf8'));
const curriculum=readFileSync(new URL('../src/curriculum.ts',import.meta.url),'utf8');
const groups=[...curriculum.matchAll(/\{name:'([^']+)',ids:\[([^\]]+)\]\}/g)].map(m=>({name:m[1],ids:[...m[2].matchAll(/'([^']+)'/g)].map(x=>x[1])}));
const byId=new Map(chapters.map(c=>[c.id,c]));
const names=new Set(all.map(t=>t.name));
const normalize=s=>s.replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const problems=[];
const curriculumIds=groups.flatMap(g=>g.ids);
for(const id of byId.keys())if(!curriculumIds.includes(id))problems.push(`${id} отсутствует в порядке чтения`);
for(const id of curriculumIds)if(!byId.has(id)||curriculumIds.filter(x=>x===id).length>1)problems.push(`${id} лишний или повторяется в порядке чтения`);
for(const id of ['s27','s32','s36','s37'])if(!groups.find(g=>g.name==='Моделирование процессов и данных')?.ids.includes(id))problems.push(`${id} должен быть в отдельном блоке моделирования`);
for(const name of names){
 const links=pinned[name];
 if(!Array.isArray(links)||!links.length){problems.push(`${name}: нет разделов`);continue}
 const seen=new Set();
 for(const {id,heading} of links){
  const chapter=byId.get(id);
  if(!chapter)problems.push(`${name}: неизвестный раздел ${id}`);
  else if(heading&&!chapter.headings.some(title=>normalize(title)===normalize(heading)))problems.push(`${name}: подпункт «${heading}» не найден в ${id}`);
  if(seen.has(id))problems.push(`${name}: повторяется ${id}`);
  seen.add(id);
 }
}
for(const name of Object.keys(pinned))if(!names.has(name))problems.push(`Лишняя ветка: ${name}`);
for(const id of ['s27','s32','s36','s37']){
 if(pinned['Требования и артефакты'].some(link=>link.id===id))problems.push(`${id} попал в требования`);
 if(!pinned['Моделирование'].some(link=>link.id===id))problems.push(`${id} отсутствует в моделировании`);
}
for(const id of ['s19','s21','s25','s26'])if(!pinned['Артефакты требований']?.some(link=>link.id===id))problems.push(`${id} отсутствует в ветке артефактов`);
for(const id of ['s61','s62','s67'])if(!pinned['Требования и артефакты']?.some(link=>link.id===id))problems.push(`${id} отсутствует в ветке требований`);
if(problems.length){console.error(problems.join('\n'));process.exitCode=1}
else console.log(`${chapters.length} разделов, ${all.length} проверенных веток; моделирование отделено от требований`);
