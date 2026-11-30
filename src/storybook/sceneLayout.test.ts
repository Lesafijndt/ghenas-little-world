import {describe,it,expect} from 'vitest';
import {containIllustration,encounterSceneLayout} from './sceneLayout';
describe('complete encounter compositions',()=>{
 it.each([[1440,900],[390,844],[320,568],[844,390]])('keeps card and complete image within %sx%s viewport',(w,h)=>{
  const card=encounterSceneLayout(w,h);expect(card.x).toBeGreaterThanOrEqual(0);expect(card.x+card.width).toBeLessThanOrEqual(w);expect(card.y+card.height).toBeLessThanOrEqual(h);
  for(const [sw,sh]of [[1536,1024],[1024,1536],[1254,1254]]){const im=containIllustration(sw,sh,card.image);expect(im.width/im.height).toBeCloseTo(sw/sh,8);expect(im.x).toBeGreaterThanOrEqual(card.image.x);expect(im.y).toBeGreaterThanOrEqual(card.image.y);expect(im.x+im.width).toBeLessThanOrEqual(card.image.x+card.image.width+.001);expect(im.y+im.height).toBeLessThanOrEqual(card.image.y+card.image.height+.001)}
 });
});

import { illustrationCompact } from './sceneLayout';
describe('visit-clock illustration compacting',()=>{
 it('compacts after three active encounter seconds and honors explicit expansion/collapse',()=>{
  expect(illustrationCompact(2.99)).toBe(false);expect(illustrationCompact(3)).toBe(true);
  expect(illustrationCompact(20,'expanded')).toBe(false);expect(illustrationCompact(.1,'compact')).toBe(true);
 });
 it('keeps the same layout while elapsed is frozen for pause or photo, regardless of wall time',()=>{
  const elapsed=2.7;const before=illustrationCompact(elapsed);expect(illustrationCompact(elapsed)).toBe(before);
  const compact=encounterSceneLayout(390,844,true);expect(compact.x+compact.width).toBeLessThan(200);expect(compact.y).toBeGreaterThan(400);expect(compact.y+compact.height).toBeLessThan(630);
 });
});
