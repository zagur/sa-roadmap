import {useEffect,useState} from 'react';
import {documentUrl,homework,TEMPLATE_URL,type HomeworkStep} from './homework';
import './homework.css';

type Props={personalUrl:string|null;done:string[];onSave:(url:string|null)=>void;onToggle:(stepId:string)=>void};

export function HomeworkSummary({done,onOpen}:{done:string[];onOpen:()=>void}){
 const total=homework.reduce((sum,item)=>sum+item.steps.length,0);
 const marked=homework.reduce((sum,item)=>sum+item.steps.filter(step=>done.includes(step.id)).length,0);
 return <section className="map-homework" aria-label="Домашние задания"><div><span className="homework-kicker">ПРАКТИКА</span><strong>Домашние задания</strong><small>{marked} из {total} отметок · отдельно от карты навыков</small></div><div className="map-homework-actions"><a href={TEMPLATE_URL} target="_blank" rel="noopener noreferrer">Шаблон ↗</a><button onClick={onOpen}>Задания <span aria-hidden="true">↗</span></button></div></section>;
}

function DocumentIcon(){
 return <svg viewBox="0 0 48 48" width="48" height="48" fill="none" aria-hidden="true"><path d="M12 5h16l8 8v29H12a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" fill="#4285F4"/><path d="M28 5v8h8" fill="#A1C2FA"/><path d="M17 22h14M17 28h14M17 34h10" stroke="white" strokeWidth="2.5" strokeLinecap="round"/></svg>;
}

function PdfPreviewIcon(){
 return <svg viewBox="0 0 32 32" width="27" height="27" fill="none" aria-hidden="true"><path d="M7 3.5h11.5l6.5 6.5V27a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M18.5 3.5V10H25" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="M10.5 15.5h11M10.5 20h8M10.5 24.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}

export default function HomeworkPage({personalUrl,done,onSave,onToggle}:Props){
 const [draft,setDraft]=useState(personalUrl||'');
 const [error,setError]=useState('');
 const [editingDoc,setEditingDoc]=useState(false);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 useEffect(()=>setDraft(personalUrl||''),[personalUrl]);
 const totalSteps=homework.reduce((sum,item)=>sum+item.steps.length,0);
 const completedSteps=homework.reduce((sum,item)=>sum+item.steps.filter(step=>done.includes(step.id)).length,0);
 const selected=homework.find(item=>item.id===selectedId);
 const standalonePdf=selected?.steps.find(step=>step.url?.endsWith('.pdf'))?.url;
 const save=()=>{
  if(!draft.trim()){onSave(null);setError('');setEditingDoc(false);return}
  const url=documentUrl(draft);
  if(!url){setError('Вставь ссылку на свою копию Google Документа.');return}
  if(url===documentUrl(TEMPLATE_URL)){setError('Это исходный шаблон. Сначала создай свою копию и вставь ссылку на неё.');return}
  onSave(url);setError('');setEditingDoc(false);
 };
 const renderSteps=(steps:HomeworkStep[],numbered=false)=><div className="homework-steps">{steps.map((step,index)=><div className="homework-step" key={step.id}>
  <div className="homework-step-main">{numbered&&<span className="homework-step-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>}<label><input type="checkbox" checked={done.includes(step.id)} onChange={()=>onToggle(step.id)}/><span><strong>{step.title}</strong>{step.detail&&<small>{step.detail}</small>}</span></label></div>
  {step.url&&<a className="homework-action-button" href={step.url} target="_blank" rel="noopener noreferrer">{step.action||'Открыть'}<span aria-hidden="true">↗</span></a>}
 </div>)}</div>;
 const renderPdf=(url:string,title:string)=><details className="homework-pdf"><summary aria-label={'Посмотреть PDF: '+title} title="Посмотреть условие PDF"><PdfPreviewIcon/></summary><div className="homework-pdf-preview"><iframe title={'Условие задания: '+title} src={url} loading="lazy"/><a className="homework-action-button homework-action-button--secondary" href={url} target="_blank" rel="noopener noreferrer">Открыть PDF отдельно<span aria-hidden="true">↗</span></a></div></details>;
 return <main className="homework-page">
  <header className="homework-header"><p className="homework-kicker">SA ROADMAP / ПРАКТИКА</p><h1>Домашние задания</h1><div className="homework-overall"><strong>{completedSteps} / {totalSteps}</strong><span>отметок сделано</span><div className="homework-meter"><i style={{width:totalSteps?completedSteps/totalSteps*100+'%':'0%'}}/></div><small>PDF-задания выполняются в твоём документе</small></div></header>
  <section className="homework-docs" aria-label="Документы для домашней работы">
   <div><span className="homework-kicker">ИСХОДНИК</span><h2>Шаблон оформления</h2><p>Открой образец и сделай собственную копию для ответов.</p><div className="homework-actions"><a href={TEMPLATE_URL} target="_blank" rel="noopener noreferrer">Открыть шаблон ↗</a><a href={TEMPLATE_URL.replace(/\/edit.*/, '/copy')} target="_blank" rel="noopener noreferrer">Создать копию ↗</a></div></div>
   <div className="homework-personal"><span className="homework-kicker">МОЙ ДОКУМЕНТ</span>
    {personalUrl&&!editingDoc?<div className="homework-document-ready"><a className="homework-document-icon" href={personalUrl} target="_blank" rel="noopener noreferrer" aria-label="Открыть мой Google Документ" title="Открыть мой Google Документ"><DocumentIcon/></a><button className="homework-edit-link" onClick={()=>setEditingDoc(true)}>Изменить ссылку</button></div>:<><h2>Привязать свою копию</h2><p>Вставь ссылку на Google Документ, в котором выполняешь задания.</p><div className="homework-connect"><input type="url" value={draft} onChange={event=>{setDraft(event.target.value);setError('')}} placeholder="https://docs.google.com/document/d/…" aria-label="Ссылка на мою копию шаблона" aria-invalid={Boolean(error)}/><button onClick={save}>{personalUrl?'Сохранить':'Привязать'}</button></div>{error&&<p className="homework-error" role="alert">{error}</p>}{personalUrl&&<div className="homework-document-controls"><button onClick={()=>{setEditingDoc(false);setDraft(personalUrl);setError('')}}>Отмена</button><button onClick={()=>{onSave(null);setDraft('');setEditingDoc(false)}}>Отвязать</button></div>}</>}
   </div>
  </section>
  <div className="homework-list-heading"><div><span className="homework-kicker">МОИ ЗАДАНИЯ</span><h2>Выбери задание</h2></div><span>{homework.length} заданий</span></div>
  <div className="homework-tiles">{homework.map((item,index)=>{const completed=item.steps.filter(step=>done.includes(step.id)).length;const hasUntrackedParts=item.parts?.some(part=>part.stepIds.length===0);const status=hasUntrackedParts?(completed===item.steps.length?'Отмечено':completed?'Часть отмечена':'Без отметок'):completed===item.steps.length?'Готово':completed?'В работе':'Не начато';return <button key={item.id} className={'homework-tile'+(selectedId===item.id?' active':'')} onClick={()=>setSelectedId(prev=>prev===item.id?null:item.id)} aria-expanded={selectedId===item.id} aria-controls="homework-detail"><span className="homework-tile-top"><span className="homework-index">{String(index+1).padStart(2,'0')}</span><span className="homework-status" data-status={status}>{status}</span></span><strong>{item.title}</strong><span className="homework-tile-bottom"><span>{completed} / {item.steps.length} {hasUntrackedParts?'отметок':'шагов'}</span><span aria-hidden="true">{selectedId===item.id?'−':'↗'}</span></span>{!hasUntrackedParts&&<span className="homework-tile-meter"><i style={{width:completed/item.steps.length*100+'%'}}/></span>}</button>})}</div>
  {selected&&<article className="homework-item homework-detail" id="homework-detail" aria-labelledby="homework-detail-title">
   <div className="homework-item-head"><span className="homework-index">ЗАДАНИЕ</span><div><h3 id="homework-detail-title">{selected.title}</h3><p>{selected.description}</p></div><button className="homework-detail-close" onClick={()=>setSelectedId(null)} aria-label="Закрыть задание">×</button></div>
   {selected.parts?selected.parts.map((part,index)=><section className="homework-part" key={part.id} aria-labelledby={'part-'+part.id}>
    <div className="homework-part-head"><span className="homework-part-index">{String(index+1).padStart(2,'0')}</span><div><h4 id={'part-'+part.id}>{part.title}</h4><p>{part.description}</p></div>{part.fileUrl&&<a className="homework-action-button homework-file-link" href={part.fileUrl} target="_blank" rel="noopener noreferrer">Открыть PDF<span aria-hidden="true">↗</span></a>}</div>
    {part.questions&&<div className="homework-questions"><ol>{part.questions.map(question=><li key={question}>{question}</li>)}</ol></div>}
    {part.stepIds.length>0&&renderSteps(selected.steps.filter(step=>part.stepIds.includes(step.id)))}
    {part.fileUrl&&renderPdf(part.fileUrl,part.title)}
   </section>):<>{renderSteps(selected.steps,true)}{standalonePdf&&renderPdf(standalonePdf,selected.title)}</>}
   <div className="homework-item-foot"><span>{selected.steps.filter(step=>done.includes(step.id)).length} / {selected.steps.length} {selected.parts?'отметок':'шагов'}</span>{personalUrl?<a className="homework-action-button homework-action-button--primary" href={personalUrl} target="_blank" rel="noopener noreferrer">Открыть мой документ<span aria-hidden="true">↗</span></a>:<span>Привяжи копию шаблона для оформления ответов</span>}</div>
  </article>}
  <p className="homework-privacy">Отметки выполнения сохраняются в этом браузере и входят в экспорт прогресса. Сайт не читает содержимое твоего Google Документа.</p>
 </main>;
}
