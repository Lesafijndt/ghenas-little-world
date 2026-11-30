import{describe,it,expect}from'vitest';
import{normalizeHeadOpacity,normalizeBodyOpacity,eyelidPixels,eyelidPatches}from'./headOpacity';
describe('render-only head texture opacity',()=>{
 it('removes observed low-alpha rectangle noise without changing any RGB channel or opaque face pixels',()=>{
  const pixels=new Uint8ClampedArray([78,66,53,13,120,94,82,97,84,64,54,183,221,173,160,251,214,165,150,255]);const before=[...pixels];normalizeHeadOpacity(pixels);expect([pixels[3],pixels[7],pixels[11]]).toEqual([0,0,0]);expect([...pixels.slice(12)]).toEqual(before.slice(12));for(let i=0;i<pixels.length;i++)if(i%4!==3)expect(pixels[i]).toBe(before[i]);
 });
 it('softens the hair/cutout boundary monotonically with no alpha jump at the threshold',()=>{
  const pixels=new Uint8ClampedArray(256*4);for(let a=0;a<256;a++)pixels[a*4+3]=a;normalizeHeadOpacity(pixels);let previous=0;for(let a=0;a<256;a++){const v=pixels[a*4+3];expect(v).toBeGreaterThanOrEqual(previous);expect(v-previous).toBeLessThanOrEqual(9);previous=v}expect(pixels[200*4+3]).toBe(0);expect(pixels[244*4+3]).toBe(245);expect(pixels[250*4+3]).toBe(250);
 });
});


describe('separate body matte cleanup',()=>{
 it('clears measured near-opaque black matte while preserving opaque printed cloth, black bow, furniture and every RGB value',()=>{
  const samples=[[2,1,1,216],[0,0,0,230],[1,0,0,245],[3,2,1,248],[245,234,212,253],[25,36,51,253],[1,1,1,253],[102,74,43,252]];
  const pixels=new Uint8ClampedArray(samples.flat());normalizeBodyOpacity(pixels);
  for(let i=0;i<samples.length;i++){expect([...pixels.slice(i*4,i*4+3)]).toEqual(samples[i].slice(0,3));expect(pixels[i*4+3]).toBe(i<4?0:samples[i][3]);}
 });
 it('uses a bounded soft transition only between matte and opaque body pixels, independently of head thresholds',()=>{
  const pixels=new Uint8ClampedArray([60,40,20,249,60,40,20,250,60,40,20,251,60,40,20,252]);normalizeBodyOpacity(pixels);expect([pixels[3],pixels[7],pixels[11],pixels[15]]).toEqual([39,126,213,252]);
  const face=new Uint8ClampedArray([221,173,160,251]);normalizeHeadOpacity(face);expect([...face]).toEqual([221,173,160,251]);
 });
});

describe('registered eyelids preserve an invariant whole head',()=>{
 it('changes alpha only inside measured eye ellipses, never mouth, hair, eyebrows or outline',()=>{
  const src=new Uint8ClampedArray(384*512*4);for(let i=0;i<src.length;i+=4){src[i]=100;src[i+1]=120;src[i+2]=140;src[i+3]=253}
  for(let frame=0;frame<8;frame++){const patch=eyelidPixels(src,frame);let count=0;
   for(let y=0;y<512;y++)for(let x=0;x<384;x++){const i=(y*384+x)*4;if(!patch[i+3])continue;count++;expect(eyelidPatches[frame].some(([cx,cy,rx,ry])=>((x-cx)/rx)**2+((y-cy)/ry)**2<1)).toBe(true);expect([...patch.slice(i,i+3)]).toEqual([100,120,140]);}
   expect(patch[(370*384+230)*4+3]).toBe(0);expect(patch[(40*384+180)*4+3]).toBe(0);if(frame<7)expect(count).toBeGreaterThan(500);else expect(count).toBe(0);
  }
 });
 it('registers the shifted closed-frame2 lids at the unchanged open-eye locations',()=>{
  const src=new Uint8ClampedArray(384*512*4);for(const[cx,cy,rx,ry,sx,sy]of eyelidPatches[2]){const i=(sy*384+sx)*4;src.set([91,122,153,253],i)}
  const p=eyelidPixels(src,2);for(const[cx,cy]of eyelidPatches[2])expect([...p.slice((cy*384+cx)*4,(cy*384+cx)*4+4)]).toEqual([91,122,153,253]);
 });
});
