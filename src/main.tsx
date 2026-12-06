import {Fragment,useEffect,useMemo,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import MindMap from './MindMap';
import HomeworkPage from './HomeworkPage';
import HomePage from './HomePage';
import ReviewPage from './ReviewPage';
import {flashcards} from './flashcards';
import {readRound} from './cardRound';
import {animateGenie} from './genieMotion';
import {topics} from './catalog';
import {groupFor,orderSections} from './curriculum';
import {focusHeading,linkedSections,parseMaterial,type Section} from './material';
import {exportStudy,mergeStudy,normalize} from './studyState';
import {useStudyStore} from './useStudyStore';
import {sectionId} from './sectionIds';
import './styles.css';

type View='home'|'map'|'reader'|'review'|'homework';
function App(){
 const [sections,setSections]=useState<Section[]>([]);
 const [study,setStudy,syncStatus,retrySync,resolveConflict,configureSyncKey]=useStudyStore();
 const [view,setView]=useState<View>('home');
 const [homeRevealComplete,setHomeRevealComplete]=useState(true);
 const switchingRef=useRef(false);
 const [topic,setTopic]=useState('Все разделы');
 const [currentId,setCurrentId]=useState<string|null>(null);
 const [focus,setFocus]=useState('');
 const [search,setSearch]=useState('');
 const [navOpen,setNavOpen]=useState(false);
 const [utilityOpen,setUtilityOpen]=useState(false);
 const utilityRef=useRef<HTMLDivElement>(null);
 const [activeHeading,setActiveHeading]=useState('');
 const [articleProgress,setArticleProgress]=useState(0);
 const [onlySaved,setOnlySaved]=useState(false);
 const [dark,setDark]=useState(()=>localStorage.getItem('sa-theme')==='dark');
 const [message,setMessage]=useState('');
 const [viewer,setViewer]=useState<{src:string;alt:string}|null>(null);
 const [imageScale,setImageScale]=useState(1);
 useEffect(()=>{if(!viewer)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setViewer(null)};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[viewer]);
 const fileRef=useRef<HTMLInputElement>(null);
 const readerRef=useRef<HTMLDivElement>(null);
 const imageFor=(target:EventTarget|null)=>{if(target instanceof HTMLImageElement)return target;if(!(target instanceof Element))return null;const previous=target.closest('.image-open')?.previousElementSibling;return previous instanceof HTMLImageElement?previous:previous?.querySelector<HTMLImageElement>('img')||null};
 const trackReading=()=>{const reader=readerRef.current;if(!reader)return;const content=reader.querySelector<HTMLElement>('.content');if(!content)return;const bounds=reader.getBoundingClientRect();const contentEnd=content.getBoundingClientRect().bottom+reader.scrollTop-bounds.top;const extent=Math.max(1,contentEnd-reader.clientHeight);setArticleProgress(Math.max(0,Math.min(100,Math.round(reader.scrollTop/extent*100))));let active='';reader.querySelectorAll<HTMLElement>('.content h3').forEach(heading=>{if(heading.getBoundingClientRect().top<=bounds.top+130)active=heading.textContent?.trim()||''});setActiveHeading(active)};
 useEffect(()=>{fetch('/materials/content.html').then(r=>{if(!r.ok)throw new Error('Материал недоступен');return r.text()}).then(html=>setSections(orderSections(parseMaterial(html)))).catch(()=>setMessage('Не удалось загрузить учебный материал'))},[]);
 useEffect(()=>{document.documentElement.dataset.theme=dark?'dark':'light';localStorage.setItem('sa-theme',dark?'dark':'light')},[dark]);
 useEffect(()=>{if(!utilityOpen)return;const close=(event:MouseEvent|KeyboardEvent)=>{if(event instanceof KeyboardEvent){if(event.key==='Escape')setUtilityOpen(false)}else if(!utilityRef.current?.contains(event.target as Node))setUtilityOpen(false)};document.addEventListener('pointerdown',close as EventListener);document.addEventListener('keydown',close);return()=>{document.removeEventListener('pointerdown',close as EventListener);document.removeEventListener('keydown',close)}},[utilityOpen]);
 const scoped=useMemo(()=>{const ids=linkedSections(topic);return sections.filter(s=>(ids===null||ids.has(s.id))&&(!onlySaved||study.bookmarks.includes(s.id))&&(!search||(`${s.title} ${s.text}`).toLowerCase().includes(search.toLowerCase())))},[sections,topic,search,onlySaved,study.bookmarks]);
 const current=scoped.find(s=>s.id===currentId)||scoped[0];
 const index=current?scoped.findIndex(s=>s.id===current.id):-1;
 const lessons=useMemo(()=>sections.filter(s=>s.kind==='lesson'),[sections]);
 const mastered=(id:string)=>study.done.includes(id);
 const countMastered=lessons.filter(s=>mastered(s.id)).length;
 const progress=(name:string)=>{const ids=linkedSections(name);const items=ids===null?lessons:lessons.filter(s=>ids.has(s.id));return items.length?Math.round(items.filter(s=>mastered(s.id)).length/items.length*100):0};
 const count=(name:string)=>{const ids=linkedSections(name);return ids===null?sections.filter(s=>s.kind!=='empty').length:sections.filter(s=>s.kind!=='empty'&&ids.has(s.id)).length};
 const referenceTopic=(name:string)=>{const ids=linkedSections(name);return ids!==null&&sections.length>0&&!lessons.some(s=>ids.has(s.id))};
 const navigate=(id:string)=>{setNavOpen(false);setActiveHeading('');setArticleProgress(0);setCurrentId(id);setFocus('');setStudy(prev=>({...prev,lastId:id}));readerRef.current?.scrollTo(0,0)};
 const transitionTo=(next:View,update?:()=>void)=>{
  if(view===next){update?.();return}
  if(switchingRef.current)return;
  const stage=document.querySelector<HTMLElement>('.view-stage');
  const source=document.querySelector<HTMLButtonElement>('.top nav button[data-view="'+view+'"]');
  const destination=document.querySelector<HTMLButtonElement>('.top nav button[data-view="'+next+'"]');
  const commit=(awaitReveal=false)=>{flushSync(()=>{if(next==='home')setHomeRevealComplete(!awaitReveal);update?.();setView(next)});window.scrollTo(0,0)};
  if(!stage||!source||!destination||!stage.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){commit();return}
  switchingRef.current=true;
  stage.classList.add('view-stage-switching');
  const priorVisibility=stage.style.visibility;
  const detailedTransition=view==='reader'||next==='reader';
  void (async()=>{
   let changed=false;
   try{
    await animateGenie(stage,source,'out',detailedTransition);
    commit(next==='home');changed=true;
    await animateGenie(stage,destination,'in',detailedTransition);
   }catch{if(!changed)commit()}
   finally{
    stage.style.visibility=priorVisibility;
    stage.classList.remove('view-stage-switching');
    switchingRef.current=false;
    if(changed&&next==='home')setHomeRevealComplete(true);
   }
  })();
 };
 const open=(name:string,id?:string)=>transitionTo('reader',()=>{setNavOpen(false);setActiveHeading('');setArticleProgress(0);const ids=linkedSections(name);const target=id||(name==='Все разделы'?sections[0]?.id:null)||sections.find(s=>s.kind==='lesson'&&(ids===null||ids.has(s.id)))?.id||sections.find(s=>s.kind==='reference'&&(ids===null||ids.has(s.id)))?.id||null;setTopic(name);setSearch('');setOnlySaved(false);setCurrentId(target);setFocus(target?focusHeading(name,target):'');setStudy(prev=>({...prev,lastId:target||prev.lastId}));});
 useEffect(()=>{if(view!=='reader'||!current)return;const timer=setTimeout(()=>{readerRef.current?.scrollTo(0,0);document.querySelectorAll('.content .topic-focus').forEach(h=>h.classList.remove('topic-focus'));if(focus){const heading=[...document.querySelectorAll('.content h3')].find(h=>h.textContent?.trim()===focus);heading?.classList.add('topic-focus');heading?.scrollIntoView({block:'start'})}},50);return()=>clearTimeout(timer)},[view,current?.id,focus]);
 useEffect(()=>{if(view!=='reader')return;document.querySelectorAll<HTMLImageElement>('.content img').forEach(image=>{image.tabIndex=0;image.setAttribute('role','button');image.setAttribute('aria-label',`Увеличить изображение: ${image.alt||'схема из материала'}`)})},[view,current?.id]);
 const markDone=(id:string)=>setStudy(prev=>({...prev,done:prev.done.includes(id)?prev.done.filter(x=>x!==id):[...prev.done,id]}));
 const toggleBookmark=(id:string)=>setStudy(prev=>({...prev,bookmarks:prev.bookmarks.includes(id)?prev.bookmarks.filter(x=>x!==id):[...prev.bookmarks,id]}));
 const toggleHomework=(id:string)=>setStudy(prev=>({...prev,homeworkDone:prev.homeworkDone.includes(id)?prev.homeworkDone.filter(step=>step!==id):[...prev.homeworkDone,id]}));
 const onImport=async(file:File|undefined)=>{if(!file)return;try{if(file.size>5_000_000)throw new Error('Файл слишком большой');const imported=normalize(JSON.parse(await file.text()));setStudy(prev=>mergeStudy(prev,imported));setMessage('Прогресс объединён с текущими данными')}catch(error){setMessage(error instanceof Error?error.message:'Не удалось прочитать файл')}finally{if(fileRef.current)fileRef.current.value=''}};
 const cardRound=readRound(study.cardRound,flashcards.map(card=>card.id));
 const nextCard=flashcards.find(card=>card.id===cardRound?.queue[0]);
 const header=<header className="top"><div className="brand"><b>SA</b> Roadmap</div><nav aria-label="Режим"><button className={view==='home'?'selected':''} data-view="home" onClick={()=>transitionTo('home')}>Главная</button><button className={view==='map'?'selected':''} data-view="map" onClick={()=>transitionTo('map')}>Карта</button><button className={view==='reader'?'selected':''} data-view="reader" onClick={()=>open('Все разделы')}>Чтение</button><button className={view==='homework'?'selected':''} data-view="homework" onClick={()=>transitionTo('homework')}>Практика</button><button className={view==='review'?'selected':''} data-view="review" onClick={()=>transitionTo('review')}>Повторение{(cardRound?.queue.length||0)>0&&<sup>{cardRound?.queue.length}</sup>}</button></nav><div className="top-actions"><button className="theme" onClick={()=>setDark(!dark)} aria-label={dark?'Светлая тема':'Тёмная тема'} title={dark?'Светлая тема':'Тёмная тема'}>{dark?'☀':'☾'}</button><div className="utility" ref={utilityRef}><button className="utility-toggle" type="button" aria-label="Открыть меню действий" aria-expanded={utilityOpen} aria-controls="utility-menu" onClick={()=>setUtilityOpen(value=>!value)}><span aria-hidden="true">☰</span></button>{utilityOpen&&<div className="utility-menu" id="utility-menu" role="group" aria-label="Действия с прогрессом"><button className="sync-indicator" title="Ключ синхронизации или повторная попытка" onClick={()=>{setUtilityOpen(false);syncStatus==='cloud'?retrySync():configureSyncKey()}} aria-label={'Синхронизация: '+syncStatus}>{syncStatus==='cloud'?'☁ Облако':syncStatus==='connecting'?'↻ Проверка':syncStatus==='error'?'⚠ Ошибка':'Локально'}</button><button onClick={()=>{setUtilityOpen(false);exportStudy(study)}}>Экспорт прогресса</button><button onClick={()=>{setUtilityOpen(false);fileRef.current?.click()}}>Импорт прогресса</button></div>}</div><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e=>void onImport(e.target.files?.[0])}/></div></header>;
 return <>{header}{syncStatus==='conflict'&&<div className="sync-conflict" role="alert"><span>На устройстве и в облаке разный прогресс. Выбери облачную копию или объедини отметки. Перед заменой можно скачать локальную копию.</span><button onClick={()=>exportStudy(study)}>Скачать локальную копию</button><button onClick={()=>resolveConflict('cloud')}>Загрузить из облака</button><button onClick={()=>resolveConflict('merge')}>Объединить отметки</button></div>}{message&&<div className="status-message" role="status">{message}<button aria-label="Скрыть сообщение" onClick={()=>setMessage('')}>×</button></div>}
  <div className="view-stage">{view==='home'&&<HomePage gaugeReady={homeRevealComplete} topics={topics} progress={progress} mastered={countMastered} total={lessons.length} reading={(()=>{const section=sections.find(s=>s.id===study.lastId)||lessons.find(s=>!study.done.includes(s.id))||lessons[0];return section?{title:section.title,group:groupFor(section.id)}:null})()} due={nextCard?{title:nextCard.question}:null} homeworkDone={study.homeworkDone} onMap={()=>transitionTo('map')} onRead={()=>open('Все разделы',study.lastId||lessons.find(s=>!study.done.includes(s.id))?.id||undefined)} onReview={()=>transitionTo('review')} onHomework={()=>transitionTo('homework')}/>}
  {view==='map'&&<MindMap topics={topics} progress={progress} count={count} preview={name=>{const ids=linkedSections(name);return sections.filter(section=>section.kind!=="empty"&&(ids===null||ids.has(section.id))).slice(0,3).map(section=>section.title)}} reference={referenceTopic} open={open} completed={countMastered} total={lessons.length} dark={dark}/>}
  {view==='homework'&&<HomeworkPage personalUrl={study.personalTemplateUrl} done={study.homeworkDone} onSave={url=>setStudy(prev=>({...prev,personalTemplateUrl:url}))} onToggle={toggleHomework}/>}
 {view==='review'&&<ReviewPage roundValue={study.cardRound} onRound={value=>setStudy(prev=>({...prev,cardRound:value}))} open={id=>open('Все разделы',id)}/>}
 {view==='reader'&&<main className="reader"><aside className={navOpen?"nav-open":""}><button className="mobile-nav-toggle" aria-expanded={navOpen} onClick={()=>setNavOpen(value=>!value)}>{navOpen?"Скрыть список тем":"Список тем"}<span aria-hidden="true">{navOpen?"−":"+"}</span></button><button className="back" onClick={()=>transitionTo('map')}>← К карте</button><label className="search"><span>⌕</span><input aria-label="Поиск по материалу" placeholder="Поиск по материалу" value={search} onChange={e=>setSearch(e.target.value)}/></label><label className="saved-filter"><input type="checkbox" checked={onlySaved} onChange={e=>setOnlySaved(e.target.checked)}/> Только закладки</label><div className="side-title">{topic} · {scoped.length}</div>{current?.subheadings.length?<nav className="subtopic-list" aria-label="Внутри текущей темы"><p>В этой теме</p>{current.subheadings.map((heading,i)=><button key={i} className={activeHeading===heading?"active":""} aria-current={activeHeading===heading?"location":undefined} onClick={()=>setFocus(heading)}>{heading}</button>)}</nav>:null}<div className="toc">{scoped.map((s,i)=><Fragment key={s.id}>{(i===0||groupFor(scoped[i-1].id)!==groupFor(s.id))&&<div className="toc-group">{groupFor(s.id)}</div>}<button data-kind={s.kind} className={current?.id===s.id?'active':''} onClick={()=>navigate(s.id)}>{s.kind==='lesson'?<span className={study.done.includes(s.id)?'check done':'check'}>{study.done.includes(s.id)?'✓':''}</span>:<span className="toc-kind" aria-hidden="true">{s.kind==='empty'?'—':'i'}</span>}{s.title}{study.bookmarks.includes(s.id)&&<span aria-label="В закладках">★</span>}</button></Fragment>)}</div></aside><div className="reading" ref={readerRef} onScroll={trackReading}><div className="reading-bar"><div><span className="reading-context">{current?groupFor(current.id):topic}</span><strong>{current?.title||"Выбери тему"}</strong></div><span className="reading-count">{current?index+1:0} / {scoped.length}</span><div className="reading-progress" role="progressbar" aria-label="Прогресс чтения статьи" aria-valuenow={articleProgress} aria-valuemin={0} aria-valuemax={100}><i style={{width:articleProgress+"%"}}/></div></div>{current?<article key={current.id}><p className="lesson-group">{groupFor(current.id)}</p><div className="lesson-heading"><div><p className="eyebrow">{current.kind==='lesson'?'ТЕМА':current.kind==='empty'?'РАЗДЕЛ':'СПРАВОЧНЫЙ МАТЕРИАЛ'} {index+1} / {scoped.length}</p><h1>{current.title}</h1></div><button className="bookmark" aria-label={study.bookmarks.includes(current.id)?'Убрать из закладок':'Добавить в закладки'} onClick={()=>toggleBookmark(current.id)}>{study.bookmarks.includes(current.id)?'★ В закладках':'☆ В закладки'}</button></div>{focus&&focus!==current.title&&<p className="focus-hint">Открыта ветка «{topic}» · нужный подпункт выделен ниже</p>}<div className="content" onClick={event=>{const image=imageFor(event.target);if(image){setViewer({src:image.src,alt:image.alt||"Изображение из материала"});setImageScale(1)}}} onKeyDown={event=>{const target=event.target;if(target instanceof HTMLImageElement&&(event.key==="Enter"||event.key===" ")){event.preventDefault();setViewer({src:target.src,alt:target.alt||"Изображение из материала"});setImageScale(1)}}} dangerouslySetInnerHTML={{__html:current.html}}/>{current.kind!=='lesson'&&<p className="reference-note">{current.kind==='empty'?'Это заголовок раздела. Учебный материал находится в следующих темах.':current.id===sectionId('s202')?'Этот раздел ещё в работе. Он доступен для чтения.':'Справочный раздел для чтения.'}</p>}<div className="pager"><button disabled={index===0} onClick={()=>navigate(scoped[index-1].id)}>← Назад</button><button disabled={index===scoped.length-1} onClick={()=>navigate(scoped[index+1].id)}>Дальше →</button></div>{current.kind==='lesson'&&<div className="reading-finish"><button type="button" className={study.done.includes(current.id)?'is-done':''} aria-pressed={study.done.includes(current.id)} onClick={()=>markDone(current.id)}>{study.done.includes(current.id)?'✓ Прочитано':'Отметить прочитанным'}</button></div>}</article>:<div className="empty">{sections.length?'Нет подходящих тем. Сбрось поиск или фильтр закладок.':'Загружаю материал…'}</div>}</div></main>}
 </div>{viewer&&<div className="image-viewer" role="dialog" aria-modal="true" aria-label={viewer.alt} onClick={()=>setViewer(null)}><div className="image-viewer-toolbar" onClick={event=>event.stopPropagation()}><span>{viewer.alt}</span><button onClick={()=>setImageScale(value=>Math.max(.5,Math.round((value-.25)*100)/100))} aria-label="Уменьшить изображение">−</button><span>{Math.round(imageScale*100)}%</span><button onClick={()=>setImageScale(value=>Math.min(4,Math.round((value+.25)*100)/100))} aria-label="Увеличить изображение">+</button><button onClick={()=>setImageScale(1)}>100%</button><button autoFocus onClick={()=>setViewer(null)} aria-label="Закрыть изображение">✕</button></div><div className="image-viewer-canvas" onClick={event=>event.stopPropagation()}><img src={viewer.src} alt={viewer.alt} style={{width:`${imageScale*100}%`}}/></div></div>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>);
