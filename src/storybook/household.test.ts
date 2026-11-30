import{describe,it,expect}from'vitest';
import{initialHousehold,advanceHousehold}from'./household';
import{cast}from'./simulation';
describe('coordinated household chores',()=>{
 it.each(['read','wash','rock','phone']as const)('approaches and returns continuously for %s; reserves real guests',kind=>{
  const s=initialHousehold();s.cooldown=0;s.requested=kind;advanceHousehold(s,.01,cast,null,false);const origins=structuredClone(s.visit!.origins);let prior=structuredClone(s.visit!.positions);
  for(let i=0;i<2500&&s.visit;i++){advanceHousehold(s,.01,cast,null,false);if(s.visit){for(const [id,p]of Object.entries(s.visit.positions)){expect(Math.hypot(p.x-prior[id].x,p.y-prior[id].y)).toBeLessThan(6)}prior=structuredClone(s.visit.positions)}}
  expect(s.visit).toBeNull();expect(Object.keys(origins)).toContain('irina');expect(Object.keys(origins)).toHaveLength(kind==='wash'?2:1);
 });
 it('never starts during a player/owner visit and freezes all positions while reserved characters interact',()=>{
  const s=initialHousehold();s.cooldown=0;advanceHousehold(s,.1,cast,'irina',false);expect(s.visit).toBeNull();advanceHousehold(s,.1,cast,null,true);expect(s.visit).toBeNull();s.requested='wash';advanceHousehold(s,.1,cast,null,false);const before=structuredClone(s);advanceHousehold(s,.1,cast,'riki',false);expect(s).toEqual(before);advanceHousehold(s,0,cast,null,false);expect(s).toEqual(before);
 });
});
