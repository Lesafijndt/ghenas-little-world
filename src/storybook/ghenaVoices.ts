export type GhenaVoiceId='contact'|'answer'|'soft'|'alarm'|'hiss';
export const ghenaVoices=[
 {id:'contact',label:'Позвать',description:'Когда хочется найти свою стайку.',action:'chirp'},
 {id:'answer',label:'Ответить',description:'Для переклички со знакомым голосом.',action:'chirp'},
 {id:'soft',label:'Тихо чирикнуть',description:'Негромкий звук в спокойной обстановке.',action:'chirp'},
 {id:'alarm',label:'Громко позвать',description:'Возбуждение или тревога — зависит от ситуации.',action:'chirp'},
 {id:'hiss',label:'Пошипеть',description:'Возможный сигнал: нужно больше пространства.',action:'preen'},
].map(v=>({...v,id:v.id as GhenaVoiceId,url:`/audio/ghena-${v.id}.mp3`,verifiedFemale:true,available:true,provenance:'recorded' as const}));
/** Shared admission policy; simulation-independent audio clock, no muted/paused starts. */
export function canPlayGhena(now:number,last:number,paused:boolean,muted:boolean,volume:number){return !paused&&!muted&&volume>0&&now-last>=.3;}
