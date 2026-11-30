import {describe,it,expect}from'vitest';
import{initialCatPetting,advanceCatPetting,pettingGeometry,pettingBlend,catPetPositions}from'./catPetting';
const actors=[{id:'irina',kind:'human',x:3160,y:1080,name:'',text:''},{id:'suzi',kind:'cat',x:3210,y:1200,name:'',text:''}];
const options={busy:false,playerTarget:null,weather:'clear',hour:12,reduced:false,artReady:true};
describe('cat visits for grounded petting',()=>{
 it('approaches, touches the authored hand position, responds then returns continuously with frozen-route origins',()=>{
  const s=initialCatPetting();s.cooldown=0;let contact=false,returning=false,previous={x:actors[1].x,y:actors[1].y};
  for(let i=0;i<600;i++){advanceCatPetting(s,.05,actors,options);if(!s.visit)break;const v=s.visit;
   expect(Math.hypot(v.position.x-previous.x,v.position.y-previous.y)).toBeLessThan(3);previous={...v.position};
   if(v.phase==='contact'){contact=true;expect(v.position.x).toBe(v.owner.x+pettingGeometry.hand.x);expect(v.position.y-pettingGeometry.catHeadHeight).toBe(v.owner.y+pettingGeometry.hand.y);expect(pettingBlend(v)).toBe(1)}
   returning||=v.phase==='return';expect(catPetPositions(v)[v.catId]).toEqual(v.position);
  }
  expect(contact).toBe(true);expect(returning).toBe(true);expect(s.visit).toBeNull();expect(previous.x).toBeCloseTo(actors[1].x,1);expect(s.cooldown).toBeGreaterThan(80);
 });
 it('gives Ghena/owner/household priority and blocks new visits in quiet/reduced-motion/missing-art cases',()=>{
  for(const change of[{busy:true},{playerTarget:'irina'},{playerTarget:'suzi'},{weather:'rain'},{hour:23},{reduced:true},{artReady:false}]){const s=initialCatPetting();s.cooldown=0;advanceCatPetting(s,.1,actors,{...options,...change});expect(s.visit).toBeNull()}
  const s=initialCatPetting();s.cooldown=0;advanceCatPetting(s,.1,actors,options);const point={...s.visit!.position};advanceCatPetting(s,.01,actors,{...options,playerTarget:'irina'});expect(s.visit!.phase).toBe('return');expect(Math.hypot(s.visit!.position.x-point.x,s.visit!.position.y-point.y)).toBeLessThan(.1);
 });
 it('holds the contacted cat anchor still while Ghena has priority',()=>{
  const s=initialCatPetting();s.cooldown=0;advanceCatPetting(s,.1,actors,options);const before=structuredClone(s.visit);
  for(let i=0;i<20;i++)advanceCatPetting(s,.1,actors,{...options,playerTarget:'suzi'});
  expect(s.visit).toEqual(before);
 });
 it('does not cross blocked ground or recruit distant cats; zero tick stays unchanged',()=>{
  const s=initialCatPetting();s.cooldown=0;const before=structuredClone(s);advanceCatPetting(s,0,actors,options);expect(s).toEqual(before);
  advanceCatPetting(s,.1,[actors[0],{...actors[1],x:1200}],options);expect(s.visit).toBeNull();
 });
});
