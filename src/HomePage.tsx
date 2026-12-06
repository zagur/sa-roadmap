import {homework} from './homework';
import type {Topic} from './catalog';
import {useEffect,useState} from 'react';
import type {CSSProperties} from 'react';
import './home.css';

type Props={gaugeReady:boolean;topics:Topic[];progress:(name:string)=>number;mastered:number;total:number;reading:{title:string;group:string}|null;due:{title:string}|null;homeworkDone:string[];onMap:()=>void;onRead:()=>void;onReview:()=>void;onHomework:()=>void};

export default function HomePage({gaugeReady,topics,progress,mastered,total,reading,due,homeworkDone,onMap,onRead,onReview,onHomework}:Props){
 const next=homework.flatMap(item=>item.steps.map(step=>({item,step}))).find(({step})=>!homeworkDone.includes(step.id));
 const homeworkTotal=homework.reduce((sum,item)=>sum+item.steps.length,0);
 const homeworkMarked=homework.reduce((sum,item)=>sum+item.steps.filter(step=>homeworkDone.includes(step.id)).length,0);
 const percentage=total?Math.round(mastered/total*100):0;
 const [gaugeValue,setGaugeValue]=useState(0);
 const [displayPercentage,setDisplayPercentage]=useState(0);
 useEffect(()=>{
  if(!gaugeReady){
   setGaugeValue(0);
   setDisplayPercentage(0);
   return;
  }
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   setGaugeValue(percentage);
   setDisplayPercentage(percentage);
   return;
  }
  setGaugeValue(0);
  setDisplayPercentage(0);
  let frame=0;
  const start=performance.now();
  const ease=(value:number)=>value<.5?4*value*value*value:1-Math.pow(-2*value+2,3)/2;
  const animate=(now:number)=>{
   const elapsed=Math.max(0,now-start);
   let value:number;
   if(elapsed<1100)value=100*ease(elapsed/1100);
   else if(elapsed<1900)value=100*(1-ease((elapsed-1100)/800));
   else value=percentage*ease(Math.min(1,(elapsed-1900)/900));
   setGaugeValue(value);
   setDisplayPercentage(elapsed<1900?0:Math.round(value));
   if(elapsed<2800)frame=requestAnimationFrame(animate);
  };
  frame=requestAnimationFrame(animate);
  return ()=>cancelAnimationFrame(frame);
 },[percentage,gaugeReady]);
 const angle=Math.PI*(1-gaugeValue/100);
 const needleX=120+72*Math.cos(angle);
 const needleY=125-72*Math.sin(angle);
 const mix=(from:string,to:string,part:number)=>`color-mix(in srgb, ${from} ${100-part}%, ${to} ${part}%)`;
 const arcColor=gaugeValue<=50?mix('var(--accent)','var(--gauge-yellow)',gaugeValue*2):gaugeValue<=70?mix('var(--gauge-yellow)','var(--gauge-orange)',(gaugeValue-50)*5):mix('var(--gauge-orange)','var(--gauge-red)',(gaugeValue-70)*100/30);
 return <><div className="home-scene" aria-hidden="true"><svg className="home-route-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" focusable="false"><path className="home-route-line" d="M 1520 80 C 1330 20 1170 65 1050 200 S 870 370 735 440 S 500 615 270 740"/><path className="home-route-arc" d="M 1170 55 A 195 195 0 0 1 1440 300"/><circle className="home-route-node" cx="1050" cy="200" r="4"/><circle className="home-route-node" cx="735" cy="440" r="4"/><circle className="home-route-node" cx="270" cy="740" r="4"/></svg></div><main className="home-page">
  <div className="home-intro"><div><h1>Systems<br/>Analyst<span className="home-senior">Senior track</span></h1></div><div className="home-gauge" data-ready={gaugeReady} role="progressbar" aria-label="Освоение тем" aria-valuenow={mastered} aria-valuemax={total||1} aria-valuemin={0} aria-valuetext={`${mastered} из ${total} тем освоено`}><div className="home-gauge-face"><svg viewBox="0 0 240 155" aria-hidden="true"><path className="gauge-arc gauge-arc-base" d="M 26 125 A 94 94 0 0 1 214 125" pathLength="100"/><path className="gauge-arc gauge-arc-light" d="M 26 125 A 94 94 0 0 1 214 125" pathLength="100" strokeDashoffset={100-gaugeValue} style={{stroke:arcColor,filter:`drop-shadow(0 0 4px ${arcColor})`}}/>{Array.from({length:21},(_,i)=>{const a=Math.PI+i*Math.PI/20;const x1=120+77*Math.cos(a),y1=125+77*Math.sin(a),x2=120+(i%5===0?91:86)*Math.cos(a),y2=125+(i%5===0?91:86)*Math.sin(a);return <line key={i} className="gauge-tick" style={{animationDelay:`${.18+i*.018}s`}} x1={x1} y1={y1} x2={x2} y2={y2}/>})}<text className="gauge-label" x="22" y="145">0</text><text className="gauge-label" x="112" y="22">50</text><text className="gauge-label" x="205" y="145">100</text><text className="gauge-percent" x="120" y="109" textAnchor="middle">{displayPercentage}%</text><g className="gauge-needle"><line x1="120" y1="125" x2={needleX} y2={needleY}/><circle cx="120" cy="125" r="7"/></g></svg></div><p>ОСВОЕНО</p></div></div>
  <div className="home-grid"><section className="home-next" aria-labelledby="home-next-title"><div className="home-card-top"><span>01 / ПРОДОЛЖИТЬ</span><span className="home-status">{reading?'В процессе':'Начало пути'}</span></div><div><p className="home-overline">{reading?.group||'УЧЕБНЫЙ МАТЕРИАЛ'}</p><h2 id="home-next-title">{reading?.title||'Начать изучение'}</h2><p>{reading?'Открой последнюю тему и продолжи читать материал.':'Открой первую тему учебного материала.'}</p></div><button className="home-primary" onClick={onRead}>{reading?'Вернуться к теме':'Начать чтение'} <span aria-hidden="true">↗</span></button></section>
  <section className="home-map-card" aria-labelledby="home-map-title"><div className="home-card-top"><span>02 / КАРТА НАВЫКОВ</span><span>{topics.length} направлений</span></div><h2 id="home-map-title">Весь маршрут</h2><button className="home-map-preview" onClick={onMap} aria-label="Открыть полную интерактивную карту навыков"><span className="home-map-spine" aria-hidden="true"/>{topics.map((item,index)=><span key={item.name} className="home-map-node" style={{top:`${10+(index%4)*22}%`,left:index<4?'5%':'53%','--node-progress':`${progress(item.name)}%`} as CSSProperties}><span className="home-map-node-dot"/><span className="home-map-node-label">{item.name}</span></span>)}</button><button className="home-link" onClick={onMap}>Открыть карту <span aria-hidden="true">→</span></button></section>
  <section className="home-small-card" aria-labelledby="home-review-title"><div className="home-card-top"><span>03 / ПОВТОРЕНИЕ</span><span className="home-status">{due?'В очереди':'Новый круг'}</span></div><h2 id="home-review-title">{due?.title||'Начать карточки'}</h2><p>{due?'Продолжи текущий круг карточек.':'Запусти круг из всех доступных карточек.'}</p><button className="home-link" onClick={onReview}>К повторению <span aria-hidden="true">→</span></button></section>
  <section className="home-small-card" aria-labelledby="home-practice-title"><div className="home-card-top"><span>04 / ПРАКТИКА</span><span className="home-status">{homeworkMarked} / {homeworkTotal} отметок</span></div><h2 id="home-practice-title">{next?next.item.title:'Домашние задания'}</h2><p>{next?`Следующий шаг: ${next.step.title}.`:'Отметки сделаны. Остальные части заданий доступны в карточках практики.'}</p><button className="home-link" onClick={onHomework}>Открыть практику <span aria-hidden="true">→</span></button></section></div>
 </main></>;
}
