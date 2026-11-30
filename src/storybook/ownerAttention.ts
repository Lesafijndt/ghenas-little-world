import { ownerContactDuration } from "./totoshaSongs";
export type BirdPoint = {x:number;y:number};
export type OwnerVisit = {phase:"approach"|"contact"|"depart";elapsed:number;origin:BirdPoint;position:BirdPoint;action:"scratch"|"feed"|"rest"};
export type OwnerAttention = {cooldown:number;count:number;visit:OwnerVisit|null};
export const initialOwnerAttention=():OwnerAttention=>({cooldown:35,count:0,visit:null});
const ease=(x:number)=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q)};
export function advanceOwnerAttention(s:OwnerAttention,dt:number,owner:BirdPoint,free:BirdPoint,playerPriority:boolean){
 const h=Math.max(0,Math.min(.1,dt));
 if(!s.visit){if(playerPriority)return;s.cooldown-=h;if(s.cooldown>0)return;const action=(["scratch","feed","rest"]as const)[s.count++%3];s.visit={phase:"approach",elapsed:0,origin:{...free},position:{...free},action};}
 const v=s.visit;
 if(playerPriority&&v.phase!=="depart"){v.phase="depart";v.elapsed=0;v.origin={...v.position};}
 v.elapsed+=h;
 if(v.phase==="approach"){const p=ease(v.elapsed/6);v.position={x:v.origin.x+(owner.x-v.origin.x)*p,y:v.origin.y+(owner.y-v.origin.y)*p-Math.sin(p*Math.PI)*65};if(v.elapsed>=6){v.phase="contact";v.elapsed=0;v.position={...owner};}}
 else if(v.phase==="contact"){v.position={...owner};if(v.elapsed>=ownerContactDuration){v.phase="depart";v.elapsed=0;v.origin={...v.position};}}
 else{const p=ease(v.elapsed/4);v.position={x:v.origin.x+(free.x-v.origin.x)*p,y:v.origin.y+(free.y-v.origin.y)*p-Math.sin(p*Math.PI)*85};if(v.elapsed>=4){s.visit=null;s.cooldown=105;}}
}
