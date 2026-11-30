import{describe,it,expect}from'vitest';
import{yardDoor,yardWallCrop,yardWallPatch,yardWallDoor,wallDoorY,wallPatchAlpha,doorAction,advanceDoorPose}from'./yardDoor';
import{initialStory,validateStory,canWalk,nearest,props}from'./simulation';
describe('pedestrian door by the main gate',()=>{
 it('is reachable through the existing prop interaction lookup',()=>{const s=initialStory();s.x=yardDoor.x;s.y=yardDoor.y+65;expect(canWalk(s.x,s.y)).toBe(true);expect(nearest(s)?.id).toBe('yard-door');expect(props.find(p=>p.id==='yard-door')?.kind).toBe('door')});
 it('preserves its open state in saves and defaults legacy/malformed states closed',()=>{const s=initialStory();expect(s.yardDoorOpen).toBe(false);expect(validateStory({...s,yardDoorOpen:true}).yardDoorOpen).toBe(true);expect(validateStory({...s,yardDoorOpen:'true'}).yardDoorOpen).toBe(false);const {yardDoorOpen,...legacy}=s;expect(validateStory(legacy).yardDoorOpen).toBe(false)});
 it('clips both states to the arch and thin reveal, leaving all surrounding wall pixels transparent',()=>{
  expect(yardWallPatch.x).toBeCloseTo(yardWallCrop.x/1774*3600);expect(yardWallPatch.y).toBeCloseTo(yardWallCrop.y/887*1800);
  const alpha=(x:number,y:number)=>wallPatchAlpha(x/164,y/176);
  for(const [x,y]of[[0,0],[25,60],[120,60],[70,20],[48,90],[95,90],[70,145],[50,37]])expect(alpha(x,y)).toBe(0);
  for(const [x,y]of[[71.5,39],[71.5,60],[52,100],[91,100],[71.5,139]])expect(alpha(x,y)).toBe(1);
  expect(wallDoorY(yardWallDoor.archTop)).toBe(39);expect(wallDoorY(139)).toBe(125);
  expect(208+wallDoorY(139)).toBe(333);expect(wallDoorY(142)).toBeCloseTo(127.58);
 });
 it('opens/closes with bounded reversible patch crossfade and respects pause/reduced motion',()=>{let open=0;for(let i=0;i<100;i++){const next=advanceDoorPose(open,true,.016);expect(next-open).toBeLessThan(.027);open=next}expect(open).toBe(1);expect(advanceDoorPose(.5,true,0)).toBe(.5);expect(advanceDoorPose(.5,false,.016,true)).toBe(0);for(let i=0;i<100;i++)open=advanceDoorPose(open,false,.016);expect(open).toBe(0);expect(doorAction(false)).toBe('Открыть калитку');expect(doorAction(true)).toBe('Закрыть калитку')});
});
