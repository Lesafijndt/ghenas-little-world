import {describe,it,expect} from 'vitest';
import {storeCatSprite,revisedCats,rollNames,rollingPoseBlend,mainCatBounds} from './catArt';
describe('authored cat atlas routing',()=>{
 it('excludes detached fragments of neighbouring atlas animals',()=>{
  const pixels=new Uint8ClampedArray(8*8*4);
  for(const [x,y] of [[2,3],[3,3],[2,4],[3,4],[7,0]])pixels[(y*8+x)*4+3]=255;
  expect(mainCatBounds(pixels,8,8)).toEqual({count:4,minX:2,minY:3,maxX:3,maxY:4});
  expect(rollingPoseBlend(2).blend).toBe(0);
  expect(rollingPoseBlend(2).first).toBe(rollingPoseBlend(2).second);
 });
 it('always prefers revisions, independently of load order and retains missing-revision fallback',()=>{
  for(const order of[[0,2],[2,0]]){const images=new Map<string,string>(),owners=new Map<string,number>();for(const priority of order)storeCatSprite(images,owners,'suzi',String(priority),priority);expect(images.get('suzi')).toBe('2')}
  const images=new Map<string,string>();storeCatSprite(images,new Map(),'grey','fallback',0);expect(images.get('grey')).toBe('fallback');
 });
 it('maps both layouts exactly and keeps rolling frame interpolation bounded',()=>{
  expect(revisedCats).toEqual(['suzi','suzi-walk','grey','grey-walk']);expect(rollNames).toHaveLength(24);expect(rollNames[15]).toBe('suzi-roll-side');expect(rollNames[23]).toBe('grey-roll-other');
  for(let roll=0;roll<3;roll+=.01){const pose=rollingPoseBlend(roll);expect(pose.weight).toBeGreaterThanOrEqual(0);expect(pose.weight).toBeLessThanOrEqual(1);expect(pose.blend).toBeGreaterThanOrEqual(0);expect(pose.blend).toBeLessThanOrEqual(1)}
 });
});
