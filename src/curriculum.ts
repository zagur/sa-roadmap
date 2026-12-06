import {architectureChildren,databaseChildren,sqlChildren,type Section} from './material';
import {sectionId} from './sectionIds';

// Порядок чтения независим от расположения заголовков в исходном документе.
// Идентификаторы разделов сохраняются, поэтому прогресс и заметки не теряются.
export const groups=[
 {name:'Введение и ориентиры',ids:['s0','s1','s2','s3','s4','s5','s6']},
 {name:'Роль аналитика',ids:['s7','s8','s9','s10','s11','s12']},
 {name:'Методологии разработки',ids:['s13','s14','s15','s16']},
 {name:'Требования и их артефакты',ids:['s18','s19','s20','s21','s23','s24','s25','s26','s41','s45','s55','s60','s61','s62','s67']},
 {name:'Моделирование процессов и данных',ids:['s27','s32','s36','s37']},
 {name:'Интерфейсы',ids:['s56']},
 {name:'Технические основы',ids:['s68','s69','s88','s89','s90','s91','s93','s112']},
 {name:'Базы данных и SQL',ids:['s169',...databaseChildren,'s70',...sqlChildren]},
 {name:'Интеграции и API',ids:['s128','s129','s132','s149','s155','s163']},
 {name:'Архитектура',ids:['s136',...architectureChildren,'s148','s202']},
 {name:'Собеседование и повторение',ids:['s59','s201']}
] as const;
const ranks=new Map<string,number>(groups.flatMap((group,groupIndex)=>group.ids.map((id,itemIndex)=>[sectionId(id),groupIndex*100+itemIndex] as const)));
const labels=new Map<string,string>(groups.flatMap(group=>group.ids.map(id=>[sectionId(id),group.name] as const)));
export const groupFor=(id:string)=>labels.get(id)||'Другие разделы';
export const orderSections=(sections:Section[])=>[...sections].sort((a,b)=>(ranks.get(a.id)??9999)-(ranks.get(b.id)??9999));
