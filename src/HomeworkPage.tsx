import {useEffect,useState} from 'react';
import {documentUrl,homework,TEMPLATE_URL} from './homework';
import './homework.css';

type Props={personalUrl:string|null;done:string[];links:Record<string,string>;onSave:(url:string|null)=>void;onLink:(id:string,url:string|null)=>void;onToggle:(stepId:string)=>void};

export function HomeworkSummary({done,onOpen}:{done:string[];onOpen:()=>void}){
 const finished=homework.filter(item=>item.steps.every(step=>done.includes(step.id))).length;
 return <section className="map-homework" aria-label="Домашние задания"><div><span className="homework-kicker">ПРАКТИКА</span><strong>Домашние задания</strong><small>{finished} из {homework.length} завершено · отдельно от карты навыков</small></div><div className="map-homework-actions"><a href={TEMPLATE_URL} target="_blank" rel="noopener noreferrer">Шаблон ↗</a><button onClick={onOpen}>Задания <span aria-hidden="true">↗</span></button></div></section>;
}

function DocumentIcon(){
 return <svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true"><path d="M12 5h16l8 8v29H12a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#4285F4"/><path d="M28 5v8h8" fill="#A1C2FA"/><path d="M17 22h14M17 28h14M17 34h10" stroke="white" strokeWidth="2.5" strokeLinecap="round"/></svg>;
}

export default function HomeworkPage({personalUrl,done,links,onSave,onLink,onToggle}:Props){
 const [draft,setDraft]=useState(personalUrl||'');
 const [error,setError]=useState('');
 const [editingDoc,setEditingDoc]=useState(false);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [linkDrafts,setLinkDrafts]=useState<Record<string,string>>({});
 const [linkErrors,setLinkErrors]=useState<Record<string,string>>({});
 useEffect(()=>setDraft(personalUrl||''),[personalUrl]);
 const finished=homework.filter(item=>item.steps.every(step=>done.includes(step.id))).length;
 const totalSteps=homework.reduce((sum,item)=>sum+item.steps.length,0);
 const completedSteps=homework.reduce((sum,item)=>sum+item.steps.filter(step=>done.includes(step.id)).length,0);
 const selected=homework.find(item=>item.id===selectedId);
 const save=()=>{
  if(!draft.trim()){onSave(null);setError('');setEditingDoc(false);return}
  const url=documentUrl(draft);
  if(!url){setError('Вставь ссылку на свою копию Google Документа.');return}
  if(url===documentUrl(TEMPLATE_URL)){setError('Это исходный шаблон. Сначала создай свою копию и вставь ссылку на неё.');return}
  onSave(url);setError('');setEditingDoc(false);
 };
 const saveAnswer=(id:string,savedLink:string|undefined)=>{
  const raw=(linkDrafts[id]??savedLink??'').trim();
  const url=raw?documentUrl(raw):null;
  if(raw&&!url){setLinkErrors(prev=>({...prev,[id]:'Вставь ссылку на Google Документ.'}));return}
  onLink(id,url);
  setLinkErrors(prev=>({...prev,[id]:''}));
 };
 return <main className="homework-page">
  <header className="homework-header"><p className="homework-kicker">SA ROADMAP / ПРАКТИКА</p><h1>Домашние задания</h1><div className="homework-overall"><strong>{finished} / {homework.length}</strong><span>заданий завершено</span><div className="homework-meter"><i style={{width:totalSteps?completedSteps/totalSteps*100+'%':'0%'}}/></div><small>{completedSteps} из {totalSteps} шагов выполнено</small></div></header>
  <section className="homework-docs" aria-label="Документы для домашней работы">
   <div><span className="homework-kicker">ИСХОДНИК</span><h2>Шаблон оформления</h2><p>Открой образец и сделай собственную копию для ответов.</p><div className="homework-actions"><a href={TEMPLATE_URL} target="_blank" rel="noopener noreferrer">Открыть шаблон ↗</a><a href={TEMPLATE_URL.replace(/\/edit.*/, '/copy')} target="_blank" rel="noopener noreferrer">Создать копию ↗</a></div></div>
   <div className="homework-personal"><span className="homework-kicker">МОЙ ДОКУМЕНТ</span>
    {personalUrl&&!editingDoc?<div className="homework-document-ready"><a className="homework-document-icon" href={personalUrl} target="_blank" rel="noopener noreferrer" aria-label="Открыть мой Google Документ" title="Открыть мой Google Документ"><DocumentIcon/></a><button className="homework-edit-link" onClick={()=>setEditingDoc(true)}>Изменить ссылку</button></div>:<><h2>Привязать свою копию</h2><p>Вставь ссылку на Google Документ, в котором выполняешь задания.</p><div className="homework-connect"><input type="url" value={draft} onChange={event=>{setDraft(event.target.value);setError('')}} placeholder="https://docs.google.com/document/d/…" aria-label="Ссылка на мою копию шаблона" aria-invalid={Boolean(error)}/><button onClick={save}>{personalUrl?'Сохранить':'Привязать'}</button></div>{error&&<p className="homework-error" role="alert">{error}</p>}{personalUrl&&<div className="homework-document-controls"><button onClick={()=>{setEditingDoc(false);setDraft(personalUrl);setError('')}}>Отмена</button><button onClick={()=>{onSave(null);setDraft('');setEditingDoc(false)}}>Отвязать</button></div>}</>}
   </div>
  </section>
  <div className="homework-list-heading"><div><span className="homework-kicker">МОИ ЗАДАНИЯ</span><h2>Выбери задание</h2></div><span>{homework.length} заданий</span></div>
  <div className="homework-tiles">{homework.map((item,index)=>{const completed=item.steps.filter(step=>done.includes(step.id)).length;const status=completed===item.steps.length?'Готово':completed?'В работе':'Не начато';return <button key={item.id} className={'homework-tile'+(selectedId===item.id?' active':'')} onClick={()=>setSelectedId(prev=>prev===item.id?null:item.id)} aria-expanded={selectedId===item.id} aria-controls="homework-detail"><span className="homework-tile-top"><span className="homework-index">{String(index+1).padStart(2,'0')}</span><span className="homework-status" data-status={status}>{status}</span></span><strong>{item.title}</strong><span className="homework-tile-bottom"><span>{completed} / {item.steps.length} шагов</span><span aria-hidden="true">{selectedId===item.id?'−':'↗'}</span></span><span className="homework-tile-meter"><i style={{width:completed/item.steps.length*100+'%'}}/></span></button>})}</div>
  {selected&&<article className="homework-item homework-detail" id="homework-detail" aria-labelledby="homework-detail-title"><div className="homework-item-head"><span className="homework-index">ЗАДАНИЕ</span><div><h3 id="homework-detail-title">{selected.title}</h3><p>{selected.description}</p></div><button className="homework-detail-close" onClick={()=>setSelectedId(null)} aria-label="Закрыть задание">×</button></div><div className="homework-steps">{selected.steps.map(step=><div className="homework-step" key={step.id}><label><input type="checkbox" checked={done.includes(step.id)} onChange={()=>onToggle(step.id)}/><span><strong>{step.title}</strong><small>{step.detail}</small></span></label>{step.url&&<a href={step.url} target="_blank" rel="noopener noreferrer">{step.action||'Открыть'} ↗</a>}</div>)}</div>{selected.steps.filter(step=>step.url?.endsWith('.pdf')).map(step=><details className="homework-pdf" key={step.id}><summary>Посмотреть условие PDF здесь</summary><iframe title={'Условие задания: '+selected.title} src={step.url} loading="lazy"/><a href={step.url} target="_blank" rel="noopener noreferrer">Открыть PDF отдельно ↗</a></details>)}<div className="homework-item-link"><label htmlFor={'answer-'+selected.id}>Ссылка на ответ по этому заданию</label><p>Можно вставить ссылку на нужную вкладку своей копии Google Документа.</p><div className="homework-connect"><input id={'answer-'+selected.id} type="url" value={linkDrafts[selected.id]??links[selected.id]??''} onChange={event=>{setLinkDrafts(prev=>({...prev,[selected.id]:event.target.value}));setLinkErrors(prev=>({...prev,[selected.id]:''}))}} placeholder="https://docs.google.com/document/d/…" aria-invalid={Boolean(linkErrors[selected.id])}/><button onClick={()=>saveAnswer(selected.id,links[selected.id])}>Сохранить</button></div>{linkErrors[selected.id]&&<p className="homework-error" role="alert">{linkErrors[selected.id]}</p>}{links[selected.id]&&<a href={links[selected.id]} target="_blank" rel="noopener noreferrer">Открыть ответ ↗</a>}</div><div className="homework-item-foot"><span>{selected.steps.filter(step=>done.includes(step.id)).length} / {selected.steps.length} шагов</span>{personalUrl?<a href={personalUrl} target="_blank" rel="noopener noreferrer">Работать в моей копии ↗</a>:<span>Привяжи копию шаблона для оформления ответов</span>}</div></article>}
  <p className="homework-privacy">Отметки выполнения сохраняются в этом браузере и входят в экспорт прогресса. Сайт не читает содержимое твоего Google Документа.</p>
 </main>;
}
