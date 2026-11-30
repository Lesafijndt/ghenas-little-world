export type RestingCat = {id:string;x:number;y:number;planted:boolean;activity:string;kind?:string};
export type CatLifePose = {roll:number;bow:number;paw:number;dust:number;partner:string;facing:number};
const smooth=(x:number)=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q)};
const hash=(id:string)=>[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17);
export const quietCatLife=():CatLifePose=>({roll:0,bow:0,paw:0,dust:0,partner:'',facing:0});
/** Shared-clock, reciprocal play; never moves an actor's interaction anchor. */
export function catLifePoses(cats:RestingCat[],time:number,options:{weather:string;hour:number;reduced:boolean;excluded?:string[]}):Record<string,CatLifePose>{
 const result:Record<string,CatLifePose>={};
 if(options.reduced||options.weather==='rain'||options.hour<6||options.hour>20)return result;
 const eligible=cats.filter(a=>a.kind==='cat'&&a.planted&&!a.activity&&!options.excluded?.includes(a.id)).sort((a,b)=>a.id.localeCompare(b.id));
 const used=new Set<string>();
 for(const a of eligible){
  if(used.has(a.id))continue;
  const b=eligible.find(b=>b.id!==a.id&&!used.has(b.id)&&Math.hypot(a.x-b.x,a.y-b.y)>=55&&Math.hypot(a.x-b.x,a.y-b.y)<190);
  if(!b)continue;
  const seed=hash(a.id+':'+b.id),period=37+seed%17,local=(Math.max(0,time)+seed%period)%period;
  if(local>10)continue;
  const envelope=smooth(local/1.4)*smooth((10-local)/1.8),beat=local*3.4;
  for(const [cat,friend,index]of[[a,b,0],[b,a,1]]as const){
   const paw=Math.pow(Math.max(0,Math.sin(beat+index*Math.PI)),3)*envelope;
   result[cat.id]={roll:0,bow:(.055+Math.sin(beat+index*Math.PI)*.095)*envelope,paw,dust:paw*.22,partner:friend.id,facing:friend.x>cat.x?1:-1};used.add(cat.id);
  }
 }
 for(const a of eligible){
  if(used.has(a.id))continue;
  const seed=hash(a.id),period=43+seed%23,local=(Math.max(0,time)+seed%period)%period;
  if(local>9)continue;
  const envelope=smooth(local/1.8)*smooth((9-local)/1.8);
  // Lean onto the flank, rock over the back, then return through the same grounded pivot.
  const roll=envelope*(2.05+Math.sin(local*1.9)*.68);
  result[a.id]={roll,bow:0,paw:Math.sin(local*7)*envelope,dust:Math.abs(Math.sin(local*2.5))*envelope,partner:'',facing:0};
 }
 return result;
}
export function blendCatLife(previous:CatLifePose,target:CatLifePose,dt:number):CatLifePose {
 const k=1-Math.exp(-Math.max(0,Math.min(.1,dt))*7);
 const mix=(a:number,b:number)=>a+(b-a)*k;
 return {roll:mix(previous.roll,target.roll),bow:mix(previous.bow,target.bow),paw:mix(previous.paw,target.paw),dust:mix(previous.dust,target.dust),partner:target.partner,facing:target.facing};
}
