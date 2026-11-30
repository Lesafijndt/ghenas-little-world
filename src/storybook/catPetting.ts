import {canWalk,type Point} from './simulation';
type Position={x:number;y:number};
export type CatPetVisit={catId:string;phase:'approach'|'contact'|'return';elapsed:number;duration:number;origin:Position;position:Position;owner:Position;target:Position;returnOrigin:Position;contact:number};
export type CatPetting={cooldown:number;count:number;visit:CatPetVisit|null};
export const initialCatPetting=():CatPetting=>({cooldown:52,count:0,visit:null});
export const pettingGeometry={height:301,anchor:[.5,.97],hand:{x:100,y:-74},catHeadHeight:79};
const ease=(x:number)=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v)};
const mix=(a:Position,b:Position,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
export function catPetPositions(v:CatPetVisit|null|undefined):Record<string,Position>{return v?{irina:v.owner,[v.catId]:v.position}:{}}
export function pettingBlend(v:CatPetVisit|null|undefined){return v?(v.phase==='approach'?ease((v.elapsed-v.duration+1)/.8):v.phase==='return'?1-ease(v.elapsed/.8):1):0}
/** Reserve owner/cat clocks while visiting; explicit higher-priority work initiates a smooth return. */
export function advanceCatPetting(s:CatPetting,dt:number,actors:Point[],options:{busy:boolean;playerTarget:string|null;weather:string;hour:number;reduced:boolean;artReady:boolean}){
 const h=Math.max(0,Math.min(.1,dt));if(!h)return;
 const blocked=options.busy||!!options.playerTarget||options.weather==='rain'||options.hour<6||options.hour>20||options.reduced||!options.artReady;
 if(!s.visit){
  if(blocked)return;s.cooldown-=h;if(s.cooldown>0)return;
  const owner=actors.find(a=>a.id==='irina');if(!owner)return;
  const target={x:owner.x+pettingGeometry.hand.x,y:owner.y+pettingGeometry.hand.y+pettingGeometry.catHeadHeight};
  const candidates=actors.filter(a=>a.kind==='cat'&&Math.hypot(a.x-target.x,a.y-target.y)<350&&
   Array.from({length:21},(_,i)=>mix(a,target,i/20)).every(p=>canWalk(p.x,p.y))).sort((a,b)=>a.id.localeCompare(b.id));
  if(!candidates.length){s.cooldown=4;return}
  const cat=candidates[s.count++%candidates.length],origin={x:cat.x,y:cat.y},distance=Math.hypot(cat.x-target.x,cat.y-target.y);
  s.visit={catId:cat.id,phase:'approach',elapsed:0,duration:Math.max(5,distance/36),origin,position:{...origin},owner:{x:owner.x,y:owner.y},target,returnOrigin:{...target},contact:0};
 }
 const v=s.visit;
 // Ghena owns the contacted cat's exact position until his encounter finishes.
 if(options.playerTarget===v.catId)return;
 if(blocked&&v.phase!=='return'){v.phase='return';v.elapsed=0;v.returnOrigin={...v.position};}
 v.elapsed+=h;
 if(v.phase==='approach'){
  v.position=mix(v.origin,v.target,ease(v.elapsed/v.duration));
  if(v.elapsed>=v.duration){v.phase='contact';v.elapsed=0;v.position={...v.target}}
 }else if(v.phase==='contact'){
  v.contact+=h;v.position={...v.target};
  if(v.elapsed>=7){v.phase='return';v.elapsed=0;v.returnOrigin={...v.position}}
 }else{
  v.position=mix(v.returnOrigin,v.origin,ease(v.elapsed/v.duration));
  if(v.elapsed>=v.duration){s.visit=null;s.cooldown=85+s.count%4*13}
 }
}
