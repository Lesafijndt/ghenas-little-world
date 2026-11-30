import {describe,it,expect,vi} from 'vitest';
import {humanHeadGeometry,headFrameIndex,originalHeadMasks,originalHeadPolygons,shouldDrawHumanHead,mappedHeadY,headVerticalSlices,mappedHeadTexture} from './humanHeadRig';
describe('whole-head art anchors',()=>{
 it('removes the bent washing face while preserving its sloping collar and shoulder',()=>{
  const outline=originalHeadPolygons['irina-life-wash'];
  const inside=(x:number,y:number)=>{
   let hit=false;
   for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [xi,yi]=outline[i],[xj,yj]=outline[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;
   }
   return hit;
  };
  expect(inside(330,150)).toBe(true);
  expect(inside(335,215)).toBe(true);
  // These garment points were inside the previous broad head ellipse.
  expect(inside(280,210)).toBe(false);
  expect(inside(305,235)).toBe(false);
  expect(inside(350,250)).toBe(false);
 });
 it('uses complete authored heads for every direction, never a facial polygon or a generated runtime face',()=>{
  expect(['front','left-three-quarter','right-three-quarter','left-profile','right-profile','down-left','down-right','closed'].map(p=>headFrameIndex(p as any))).toEqual([6,1,2,4,5,0,2,7]);expect(headFrameIndex('front','bird')).toBe(6);
 });
 it('localizes old-head removal above the collar, preserving seated furniture, book and basin',()=>{
  const inside=(id:string,x:number,y:number)=>originalHeadMasks[id].some(([cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<1);
  expect(inside('irina',285,150)).toBe(true);
  expect(inside('irina-walk',300,230)).toBe(true);
  expect(inside('irina-life-wash',240,145)).toBe(true);
  expect(inside('irina-life-read',245,65)).toBe(true);
  expect(inside('irina-life-rock',530,250)).toBe(true);
  expect(inside('irina-life-phone',410,95)).toBe(true);
  expect(inside('irina-life-rock',700,300)).toBe(false);
  expect(inside('irina-life-wash',420,560)).toBe(false);
  expect(inside('irina-life-read',320,300)).toBe(false);
  expect(inside('irina-life-phone',400,320)).toBe(false);
  for(const g of Object.values(humanHeadGeometry)){expect(g.collar[0]).toBeGreaterThan(0);expect(g.collar[0]).toBeLessThan(g.width);expect(g.collar[1]).toBeLessThan(g.height*.55);expect(g.headHeight).toBeGreaterThan(0)}
 });
});

describe('one head across body posture transitions',()=>{
 it('assigns every transition opacity to exactly one body including the half-way tie',()=>{
  for(let i=0;i<=1000;i++){const seated=i/1000;const visible=[shouldDrawHumanHead('irina-walk',1-seated),shouldDrawHumanHead('irina-life-read',seated)].filter(Boolean);expect(visible).toHaveLength(1)}
 });
 it('removes old sunglass stems above the crown in standing, walking and seated body masters',()=>{
  const inside=(id:string,x:number,y:number)=>originalHeadMasks[id].some(([cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<=1);
  for(const id of['irina','irina-kiss','irina-walk'])expect(inside(id,350,35)).toBe(true);
  expect(inside('irina-life-rock',390,185)).toBe(true);expect(inside('irina-life-phone',275,20)).toBe(true);expect(inside('irina-life-read',300,8)).toBe(true);
 });
});


describe('priority boundaries cannot silently replace a frontal head',()=>{
 it('selects the same actual frame while attention changes idle/bird/chore/action',()=>{
  expect(['idle','bird','chore','action'].map(p=>headFrameIndex('front',p as any))).toEqual([6,6,6,6]);
 });
});

describe('contact neck shortening preserves the face and other jaws',()=>{
 it('translates the entire frame2 face without scaling and compresses only the lower neck to its fixed bottom',()=>{
  expect(headVerticalSlices(2)).toEqual([[0,410,30,410],[410,102,440,72]]);
  for(const y of[0,100,240,380,410])expect(mappedHeadY(y,2)).toBe(y+30);
  expect(mappedHeadY(300,2)-mappedHeadY(200,2)).toBe(100);expect(mappedHeadY(512,2)).toBe(512);expect(mappedHeadY(511,2)).toBeLessThan(512);
 });
 it('does not compress the jaw or neck of any unverified profile painting',()=>{
  for(const frame of[0,1,3,4,5,6,7]){expect(headVerticalSlices(frame)).toEqual([[0,512,0,512]]);for(const y of[380,410,440,512])expect(mappedHeadY(y,frame)).toBe(y)}
 });
});

describe('seam-free base and blink geometry',()=>{
 it('precomposes identical integer-aligned slice maps for face and eyelids, cached outside the render loop',()=>{
  const created:any[]=[];vi.stubGlobal('document',{createElement:()=>{const calls:any[]=[];const c:any={width:0,height:0,calls,getContext:()=>({drawImage:(...args:any[])=>calls.push(args)})};created.push(c);return c}});
  try{const base={width:384,height:512}as any,eyes={width:384,height:512}as any;const a=mappedHeadTexture(base,2),b=mappedHeadTexture(eyes,2);
   expect(mappedHeadTexture(base,2)).toBe(a);expect(created).toHaveLength(2);
   expect(created[0].calls.map((c:any[])=>c.slice(1))).toEqual([[0,0,384,410,0,30,384,410],[0,410,384,102,0,440,384,72]]);
   expect(created[1].calls.map((c:any[])=>c.slice(1))).toEqual(created[0].calls.map((c:any[])=>c.slice(1)));expect(mappedHeadTexture(base,4)).toBe(base);expect(a).not.toBe(b);
  }finally{vi.unstubAllGlobals()}
 });
});


describe('approved head on kneeling petting body',()=>{
 it('registers the new collar and removes the rejected generated face and ponytail without cutting the collar or petting arm',()=>{
  expect(humanHeadGeometry['irina-pet-cat']).toEqual({collar:[690,435],headHeight:380,width:1280,height:1280});
  const outline=originalHeadPolygons['irina-pet-cat'];
  const inside=(x:number,y:number)=>{let hit=false;for(let i=0,j=outline.length-1;i<outline.length;j=i++){const a=outline[i],b=outline[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit};
  for(const [x,y]of[[700,230],[790,310],[470,230],[740,50],[680,410]])expect(inside(x,y)).toBe(true);
  for(const [x,y]of[[690,475],[560,420],[1060,930]])expect(inside(x,y)).toBe(false);
  expect(headFrameIndex('down-right','action')).toBe(2);
 });
 it('owns exactly one approved head throughout standing-to-kneeling transition',()=>{
  for(let i=0;i<=100;i++){const blend=i/100;expect([shouldDrawHumanHead('irina',1-blend),shouldDrawHumanHead('irina-pet-cat',blend)].filter(Boolean)).toHaveLength(1)}
 });
});
