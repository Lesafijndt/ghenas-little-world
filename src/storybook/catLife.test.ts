import { describe,it,expect } from 'vitest';
import {cast,actorPose} from './simulation';
import {walkingEnabled} from './routines';
import {catLifePoses,quietCatLife,blendCatLife} from './catLife';
const catsInGarden=cast.filter(a=>a.kind==='cat');
const options={weather:'clear',hour:12,reduced:false};
const cats=[{id:'suzi',kind:'cat',x:1600,y:1150,planted:true,activity:''},{id:'kesha',kind:'cat',x:1510,y:1120,planted:true,activity:''}];
describe('grounded cat life',()=>{
 it('coordinates reciprocal nearby play with alternating paw turns and bounded poses',()=>{
  let seen=false;
  for(let t=0;t<140;t+=.1){const p=catLifePoses(cats,t,options);if(p.suzi?.partner){seen=true;expect(p.suzi.partner).toBe('kesha');expect(p.kesha.partner).toBe('suzi');expect(p.suzi.facing).toBe(-1);expect(p.kesha.facing).toBe(1);expect(p.suzi.paw*p.kesha.paw).toBeCloseTo(0,8);expect(Math.abs(p.suzi.bow)).toBeLessThan(.151)}}expect(seen).toBe(true);
 });
 it('never recruits moving, working, distant or held cats',()=>{
  for(const second of[{...cats[1],planted:false},{...cats[1],activity:'herbs'},{...cats[1],x:3200}])for(let t=0;t<70;t++){const p=catLifePoses([cats[0],second],t,options);expect(p.suzi?.partner||'').toBe('')}
  for(let t=0;t<70;t++){const p=catLifePoses(cats,t,{...options,excluded:['kesha']});expect(p.kesha).toBeUndefined();expect(p.suzi?.partner||'').toBe('')}
 });
 it('rolls through side and back, rests between bouts, and enters continuously',()=>{
  let max=0,rest=false;for(let t=0;t<150;t+=.01){const p=catLifePoses([cats[0]],t,options).suzi||quietCatLife(),q=catLifePoses([cats[0]],t+.001,options).suzi||quietCatLife();max=Math.max(max,p.roll);rest||=p.roll===0;expect(Math.abs(p.roll-q.roll)).toBeLessThan(.01)}expect(max).toBeGreaterThan(2.5);expect(max).toBeLessThan(2.8);expect(rest).toBe(true);
 });
 it('suppresses dust/play in rain, night and reduced motion; fades normal changes without overshoot',()=>{
  for(const change of[{weather:'rain'},{hour:23},{hour:4},{reduced:true}])expect(catLifePoses(cats,4,{...options,...change})).toEqual({});
  const p={...quietCatLife(),roll:2,dust:1};const q=blendCatLife(p,quietCatLife(),.016);expect(q.roll).toBeGreaterThan(0);expect(q.roll).toBeLessThan(2);expect(q.dust).toBeLessThan(1);
 });
 it('finds actual garden opportunities for all cats and a reciprocal pair',()=>{
  const found=new Set<string>();let paired=false;
  try {for(const a of catsInGarden)walkingEnabled.add(a.id);
   for(let t=0;t<2000;t+=.5){const poses=catLifePoses(catsInGarden.map(a=>({...a,...actorPose(a,t)})),t,options);for(const [id,p]of Object.entries(poses)){if(p.roll>1)found.add(id);if(p.partner&&p.paw>.2)paired=true}}
   expect(found.size).toBe(8);expect(paired).toBe(true);
  }finally{walkingEnabled.clear()}
 });
 it('finds a sustained Suzi preview using the same original-route future guard as rendering',()=>{
  try {for(const a of catsInGarden)walkingEnabled.add(a.id);
   const sample=(time:number)=>catLifePoses(cast.map(a=>({...a,...actorPose(a,time),planted:actorPose(a,time).planted&&actorPose(a,time+2.5).planted})),time,options);
   let selected=-1;
   for(let time=0;time<2000;time+=.25){if((sample(time).suzi?.roll||0)>=1.9&&[.5,1,1.5,2].every(ahead=>(sample(time+ahead).suzi?.roll||0)>1.5)){selected=time;break}}
   expect(selected).toBeGreaterThanOrEqual(0);
   expect(sample(selected+.35).suzi.roll).toBeGreaterThan(1.5);
  }finally{walkingEnabled.clear()}
 });
});
