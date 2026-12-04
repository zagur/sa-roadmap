export const TEMPLATE_URL='https://docs.google.com/document/d/1f-6Xk3SBQYJwm_BMB1Xc7dplGth4AmHzasTjF2sSMaM/edit?tab=t.0';

export type HomeworkStep={id:string;title:string;detail:string;url?:string;action?:string};
export type Homework={id:string;title:string;description:string;steps:HomeworkStep[]};

// New assignments are added here from the user's actual instructions.
export const homework:Homework[]=[{
 id:'hw-json',
 title:'JSON: тренажёр и исправление примеров',
 description:'Пройти тренажёр, исправить JSON из задания и оформить результат в своей копии шаблона.',
 steps:[
  {id:'hw-json-course',title:'Пройти JSON-тренажёр',detail:'Открой страницу сравнения JSON и выполни упражнения.',url:'https://json.qa.studio/diff',action:'Открыть тренажёр'},
  {id:'hw-json-task',title:'Исправить JSON из задания',detail:'В PDF шесть исходных фрагментов. Исправленные варианты запиши рядом с оригиналами во вкладке JSON своей копии шаблона.',url:'/homework/json-task.pdf',action:'Открыть PDF'}
 ]
}];

export function documentUrl(value:string):string|null{
 try{
  const url=new URL(value.trim());
  const match=url.pathname.match(/^\/document\/d\/([a-zA-Z0-9_-]{20,})(?:\/|$)/);
  if(url.protocol!=='https:'||url.hostname!=='docs.google.com'||!match)return null;
  const tab=url.searchParams.get('tab');
  return `https://docs.google.com/document/d/${match[1]}/edit${tab&&/^t\.[a-zA-Z0-9_-]+$/.test(tab)?`?tab=${tab}`:''}`;
 }catch{return null}
}
