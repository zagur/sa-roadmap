import {useEffect,useState} from 'react';
import {flashcards} from './flashcards';
import {answerCard,deferCard,newRound,readRound,type Grade} from './cardRound';

type Props={roundValue:string|null;onRound:(value:string)=>void;open:(id:string)=>void};

export default function ReviewPage({roundValue,onRound,open}:Props){
 const [flipped,setFlipped]=useState(false);
 const bank=flashcards.map(card=>card.id);
 const round=readRound(roundValue,bank);
 const card=round&&flashcards.find(item=>item.id===round.queue[0]);
 const nextNew=round?.queue.slice(1).find(id=>!round.seen.includes(id));
 useEffect(()=>setFlipped(false),[card?.id]);
 const save=(value:NonNullable<typeof round>)=>onRound(JSON.stringify(value));
 const start=()=>save(newRound(bank,round));
 const skip=()=>{if(!round||!card||round.queue.length<2)return;save(deferCard(round,card.id));setFlipped(false)};
 const showNew=()=>{if(!round||!card||!nextNew)return;save(deferCard(round,card.id,nextNew));setFlipped(false)};
 const rate=(grade:Grade)=>{if(!round||!card)return;save(answerCard(round,card.id,grade));setFlipped(false)};
 return <main className="review-page flashcard-page">
  <h1 className="flashcard-title">Anki Cards</h1>
  {card&&round?<>
   <div className="flashcard-scene" key={card.id}>
    <div className={flipped?'flashcard-flipper is-flipped':'flashcard-flipper'}>
     <button className="flashcard-face flashcard-front" type="button" onClick={()=>setFlipped(true)} tabIndex={flipped?-1:0} aria-hidden={flipped}>
      <span className="flashcard-side">{round.seen.includes(card.id)?'НЕ ОТВЕТИЛ':'QUESTION'} · {round.answered.length}/{bank.length}</span><strong>{card.question}</strong><span className="flashcard-flip-hint">Показать ответ ↗</span>
     </button>
     <div className="flashcard-face flashcard-back" aria-hidden={!flipped}>
      <span className="flashcard-side">ANSWER</span><p>{card.answer}</p><button className="flashcard-source" type="button" onClick={()=>open(card.sectionId)} tabIndex={flipped?0:-1}>Открыть тему ↗</button>
     </div>
    </div>
   </div>
   {flipped&&<div className="flashcard-grades">{([['again','Не вспомнил'],['hard','С трудом'],['good','Вспомнил'],['easy','Легко']] as const).map(([value,label])=><button key={value} onClick={()=>rate(value)}>{label}</button>)}</div>}
   <div className="flashcard-actions"><button className="flashcard-skip" type="button" onClick={skip} disabled={round.queue.length<2}>Пропустить</button><button className="flashcard-next" type="button" onClick={showNew} disabled={!nextNew}>Новая карточка <span aria-hidden="true">→</span></button></div>
  </>:<div className="flashcard-finished"><p>{round?'Круг завершён':'Все карточки готовы'}</p><button className="flashcard-next" type="button" onClick={start}>{round?'Начать заново':'Начать карточки'} <span aria-hidden="true">→</span></button></div>}
 </main>;
}
