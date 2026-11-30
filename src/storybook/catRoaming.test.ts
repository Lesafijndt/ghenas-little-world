import{describe,it,expect,afterEach}from'vitest';
import{routine,walkingEnabled,catGardenCircuit}from'./routines';
import{cast,canWalk}from'./simulation';
import{leisureClearing}from'./gardenLayout';
const cats=cast.filter(a=>a.kind==='cat');afterEach(()=>walkingEnabled.clear());
describe('whole-garden cat circuits',()=>{
 it('takes every cat across the garden while avoiding pond, house, coop and gazebo ground footprint',()=>{
  expect(cats).toHaveLength(8);
  for(const a of cats){walkingEnabled.add(a.id);const plan=catGardenCircuit(a),positions=[];
   for(let t=0;t<plan.duration;t+=.25){const p=routine(a,t,cast);expect(canWalk(p.x,p.y)).toBe(true);
    expect(p.x>1800&&p.x<2600&&p.y>800&&p.y<1150).toBe(false);
    const g=leisureClearing.gazebo;expect(Math.abs(p.x-g.x)<430&&p.y>g.y-180&&p.y<g.y+85).toBe(false);positions.push(p)}
   expect(Math.min(...positions.map(p=>p.x))).toBeLessThan(650);expect(Math.max(...positions.map(p=>p.x))).toBeGreaterThan(3100);
   expect(Math.min(...positions.map(p=>p.y))).toBeLessThan(800);expect(Math.max(...positions.map(p=>p.y))).toBeGreaterThan(1500);
  }
 });
 it('is continuous and speed-bounded across every waypoint, dwell and circuit seam',()=>{
  for(const a of cats){walkingEnabled.add(a.id);const plan=catGardenCircuit(a);
   for(let t=0;t<plan.duration*2;t+=.137){const p=routine(a,t,cast),q=routine(a,t+.001,cast);expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThanOrEqual(plan.speed*.001+.00001)}
   let boundary=-plan.offset;for(let lap=0;lap<3;lap++)for(let i=0;i<plan.nodes.length;i++)for(const span of[plan.nodes[i].dwell,plan.legs[i]]){boundary+=span;if(boundary>0){const p=routine(a,boundary-.0001,cast),q=routine(a,boundary+.0001,cast);expect(Math.hypot(q.x-p.x,q.y-p.y)).toBeLessThan(.013)}}
  }
 });
 it('retains planted rests and Huigi pizza/funny pose without cat watering or plant-bed props',()=>{
  const starts=[];
  for(const a of cats){walkingEnabled.add(a.id);const plan=catGardenCircuit(a);let rest=false,work=false,funny=false;starts.push(routine(a,0,cast));
   for(let t=0;t<plan.duration*2;t+=.25){const p=routine(a,t,cast);if(p.planted&&p.walkBlend===0){rest=true;const q=routine(a,t+.001,cast);expect(q.x).toBeCloseTo(p.x,3);expect(q.y).toBeCloseTo(p.y,3)}if(p.activityProgress>0){work=true;expect(p.planted).toBe(true);expect(p.walkBlend).toBe(1)}funny||=p.funny}
   expect(rest).toBe(true);expect(work).toBe(a.id==='huigi');if(a.id==='huigi')expect(funny).toBe(true);
  }
  expect(new Set(starts.map(p=>`${Math.round(p.x/100)},${Math.round(p.y/100)}`)).size).toBeGreaterThan(5);
 });
 it('does not teleport when weather changes and retains actorTime freeze and missing-walk-art fallback',()=>{
  for(const a of cats){walkingEnabled.add(a.id);for(const t of[0,20,90,170,310]){const p=routine(a,t,cast);expect(routine(a,t,cast,'rain',12)).toMatchObject({x:p.x,y:p.y,mood:'quiet'});expect(routine(a,t,cast,'clear',23)).toMatchObject({x:p.x,y:p.y,mood:'quiet'});expect(routine(a,t,cast)).toEqual(p)}walkingEnabled.delete(a.id)}
  const a=cats.find(a=>a.id==='silvestru')!;expect(routine(a,150,cast)).toMatchObject({x:a.x,y:a.y,planted:true,walkBlend:0});
 });
});
