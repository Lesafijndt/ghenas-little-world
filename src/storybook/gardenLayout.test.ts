import{describe,it,expect}from'vitest';
import{leisureClearing}from'./gardenLayout';
import{canWalk,cast}from'./simulation';
import{advanceHousehold,initialHousehold}from'./household';
describe('separate garden leisure clearing',()=>{
 it('keeps the gazebo away from the cottage doorway and both leisure approaches walkable',()=>{
  const owner=cast.find(a=>a.id==='irina')!;
  expect(leisureClearing.gazebo.x).toBeLessThan(owner.x-400);
  expect(leisureClearing.gazebo.y).toBeGreaterThan(owner.y+300);
  const benchY=leisureClearing.gazebo.y-(.96-710/1024)*leisureClearing.gazebo.height;
  const seatedHipY=leisureClearing.read.y-(620-400)*301/627;
  expect(Math.abs(benchY-seatedHipY)).toBeLessThan(5);
  for(const target of[leisureClearing.read,leisureClearing.rock,leisureClearing.wash,leisureClearing.phone])for(let i=0;i<=30;i++)expect(canWalk(owner.x+(target.x-owner.x)*i/30,owner.y+(target.y-owner.y)*i/30)).toBe(true);
  expect(leisureClearing.rock.x+310).toBeLessThan(3515);
 });
 it('actually routes reading and cocoon contact to their shared clearing without moving the default owner or perch',()=>{
  for(const kind of['read','rock']as const){const s=initialHousehold();s.cooldown=0;s.requested=kind;for(let i=0;i<70;i++)advanceHousehold(s,.1,cast,null,false);expect(s.visit?.phase).toBe('contact');expect(s.visit?.positions.irina).toEqual(leisureClearing[kind]);}
  expect(cast.find(a=>a.id==='irina')).toMatchObject({x:3160,y:1080});
 });
});

