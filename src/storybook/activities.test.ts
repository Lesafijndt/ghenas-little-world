import{describe,it,expect}from'vitest';
import{assignedActivity,activityMotion,totoshaRoute}from'./activities';
import{routine,walkingEnabled}from'./routines';
import{cast,actorSprite}from'./simulation';
import{storySizes}from'./dimensions';
import{initialOwnerAttention,advanceOwnerAttention}from'./ownerAttention';
describe('individual cozy activities and a background cockatiel visitor',()=>{
 it('alternates familiar social routines with individual visible chores, never sliding a sitting sprite',()=>{
  const huigi=cast.find(a=>a.id==='huigi')!,dog=cast.find(a=>a.id==='riki')!;
  expect(assignedActivity(huigi,0)).toBe('');expect(assignedActivity(huigi,1)).toBe('pizza');expect(assignedActivity(dog,1)).toBe('bath');
  for(const a of cast.filter(a=>a.kind==='cat'&&a.id!=='huigi'))for(let cycle=0;cycle<12;cycle++)expect(assignedActivity(a,cycle)).toBe('');
  for(const a of cast.filter(a=>a.kind==='cat')){walkingEnabled.add(a.id);for(let t=0;t<180;t+=.125){const p=routine(a,t,cast);if(p.activityProgress>0){expect(p.planted).toBe(true);expect(actorSprite(a,t)).toBe(a.id+'-walk')}const q=routine(a,t+.001,cast);expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThan(.1)}}
  for(const a of cast)walkingEnabled.delete(a.id);
 });
 it('keeps every prop action smooth at contact boundaries and freezes motion for reduced settings',()=>{
  for(const kind of ['pizza','water','seed','herbs','soil','bath']){expect(activityMotion(kind,0,2).strength).toBe(0);expect(activityMotion(kind,1,2).strength).toBe(0);for(let p=0;p<=1;p+=.01)for(const v of Object.values(activityMotion(kind,p,4)))expect(Number.isFinite(v)).toBe(true)}
  expect(activityMotion('pizza',.5,3,true).knead).toBe(0);expect(activityMotion('bath',.9,3,true).shake).toBe(0);
 });
 it('flies smoothly between authored perches and has the same metre-scale size as Ghena',()=>{
  expect(storySizes.background).toBe(storySizes.birdGround);
  for(let t=0;t<200;t+=.01){const p=totoshaRoute(t),q=totoshaRoute(t+.001);expect(Math.hypot(p.x-q.x,p.y-q.y,p.airHeight-q.airHeight)).toBeLessThan(.3);expect(p.airHeight).toBeGreaterThanOrEqual(0);expect(p.airHeight).toBeLessThanOrEqual(125)}
 });
 it('reserves the palm for one bird, pauses without a clock tick and yields continuously to player priority',()=>{
  const s=initialOwnerAttention(),owner={x:3272,y:805},free={x:1800,y:800};s.cooldown=0;
  advanceOwnerAttention(s,.1,owner,free,true);expect(s.visit).toBeNull();
  for(let i=0;i<70;i++)advanceOwnerAttention(s,.1,owner,free,false);
  expect(s.visit?.phase).toBe('contact');expect(s.visit?.position).toEqual(owner);
  const paused=structuredClone(s);advanceOwnerAttention(s,0,owner,free,false);expect(s).toEqual(paused);
  const before={...s.visit!.position};advanceOwnerAttention(s,.01,owner,free,true);expect(s.visit?.phase).toBe('depart');expect(Math.hypot(s.visit!.position.x-before.x,s.visit!.position.y-before.y)).toBeLessThan(1);
  for(let i=0;i<50;i++)advanceOwnerAttention(s,.1,owner,free,true);expect(s.visit).toBeNull();
 });
});
