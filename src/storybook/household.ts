import { leisureClearing } from "./gardenLayout";
import type { Point } from "./simulation";
export type HouseholdKind="read"|"wash"|"rock"|"phone";
type Position={x:number;y:number};
export type HouseholdVisit={kind:HouseholdKind;elapsed:number;origins:Record<string,Position>;positions:Record<string,Position>;targets:Record<string,Position>;guests:string[];phase:"approach"|"contact"|"return"};
export type HouseholdState={cooldown:number;index:number;requested:HouseholdKind|null;visit:HouseholdVisit|null};
export const initialHousehold=():HouseholdState=>({cooldown:70,index:0,requested:null,visit:null});
const ease=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*(3-2*q)};
export function advanceHousehold(s:HouseholdState,dt:number,actors:Point[],playerTarget:string|null,ownerBusy:boolean){
 const h=Math.max(0,Math.min(.1,dt));
 if(!s.visit){
  if(playerTarget||ownerBusy)return;
  s.cooldown-=h;if(s.cooldown>0)return;
  const kind=s.requested||(["read","wash","rock","phone"]as const)[s.index++%4];s.requested=null;
  const human=actors.find(a=>a.id==='irina')!;
  const guests=kind==='wash'?['riki']:[];
  const targets:Record<string,Position>={irina:kind==='read'?{...leisureClearing.read}:kind==='wash'?{...leisureClearing.wash}:kind==='rock'?{...leisureClearing.rock}:{...leisureClearing.phone}};
  if(kind==='wash') targets.riki={x:targets.irina.x+100.8,y:targets.irina.y-4.8};

  const origins:Record<string,Position>={};for(const id of ['irina',...guests]){const a=actors.find(a=>a.id===id)!;origins[id]={x:a.x,y:a.y}}
  s.visit={kind,elapsed:0,origins,positions:structuredClone(origins),targets,guests,phase:'approach'};
 }
 const v=s.visit;
 if(ownerBusy||playerTarget&&Object.hasOwn(v.origins,playerTarget))return;
 v.elapsed+=h;
 v.phase=v.elapsed<6?'approach':v.elapsed<18?'contact':'return';
 const weight=v.phase==='approach'?ease(v.elapsed/6):v.phase==='contact'?1:1-ease((v.elapsed-18)/6);
 for(const id of Object.keys(v.origins)){const a=v.origins[id],b=v.targets[id];v.positions[id]={x:a.x+(b.x-a.x)*weight,y:a.y+(b.y-a.y)*weight}}
 if(v.elapsed>=24){s.visit=null;s.cooldown=65;}
}



