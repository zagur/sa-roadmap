import aliases from './sectionIds.json';

const legacyIds=aliases as Record<string,string>;
export const sectionId=(id:string)=>legacyIds[id]||id;
export const isSectionId=(value:unknown):value is string=>typeof value==='string'&&(/^(?:s\d{1,4}|h\.[a-z0-9]+)$/.test(value));
