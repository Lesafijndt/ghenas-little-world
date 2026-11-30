import{describe,it,expect}from'vitest';
import{humanBodyGeometry,pointInBodyShape}from'./humanBodyRig';
import{advanceHumanMotion,initialHumanMotion}from'./humanMotion';
describe('localized human body motion',()=>{
 it('keeps chair frame, bench, basin front and phone face outside moving body/hand masks',()=>{
  const samples:{id:string;point:[number,number]}[]=[{id:'irina-life-rock',point:[700,500]},{id:'irina-life-rock',point:[440,970]},{id:'irina-life-read',point:[130,520]},{id:'irina-life-wash',point:[420,600]},{id:'irina-life-phone',point:[370,100]}];
  for(const{id,point}of samples){const g=humanBodyGeometry[id];expect(pointInBodyShape(g.torso,...point)).toBe(false);for(const h of g.hands)expect(pointInBodyShape(h.shape,point[0],point[1])).toBe(false)}
 });
 it('contains the actual read book, washing sponge and phone hands in animated local parts',()=>{
  for(const[id,point]of [['irina-life-read',[330,280]],['irina-life-wash',[325,550]],['irina-life-phone',[400,310]],['irina-life-rock',[475,560]]]as const){expect(humanBodyGeometry[id].hands.some(h=>pointInBodyShape(h.shape,point[0],point[1]))).toBe(true)}
 });
 it('holds two visibly different seated inclinations during one contact interval, with smooth bounded transitions',()=>{
  const s=initialHumanMotion();let back=0,forward=0,previous=0;
  for(let i=0;i<120*12;i++){const t=i/120;advanceHumanMotion(s,1/120,{position:{x:1000,y:1000},head:{x:1000,y:740},seated:true,seatTime:t,chore:'read',choreTarget:{x:990,y:830}});expect(Math.abs(s.seatLean-previous)).toBeLessThanOrEqual(.04/120+1e-10);previous=s.seatLean;if(t>4&&t<5)back=Math.min(back,s.seatLean);if(t>8&&t<9)forward=Math.max(forward,s.seatLean)}
  expect(back).toBeLessThan(-.02);expect(forward).toBeGreaterThan(.025);
 });
});




describe('petting hand registration',()=>{
 it('animates the authored palm around its actual wrist while leaving the face outside body/hand masks',()=>{
  const g=humanBodyGeometry['irina-pet-cat'];expect(g.width).toBe(1280);expect(g.height).toBe(1280);
  expect(g.hands[0].pivot).toEqual([940,920]);expect(pointInBodyShape(g.hands[0].shape,1060,930)).toBe(true);
  expect(pointInBodyShape(g.hands[0].shape,1170,955)).toBe(true);expect(pointInBodyShape(g.torso,690,230)).toBe(false);
 });
});
