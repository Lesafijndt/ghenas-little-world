import {describe,it,expect} from 'vitest';
import {portraitFamily,encounterScenes,portraitStage,activePortrait} from './portraits';
import {initialStory,cast} from './simulation';
import {createEncounter,irinaActions} from './encounters';
import {assetPaths} from './render';
describe('authored illustrated encounter scenes',()=>{
 it('requires a distinct complete scene for every Irina action and no actual photo or rejected triptych',()=>{
  expect(Object.keys(encounterScenes)).toEqual(irinaActions.map(a=>a.id));
  expect(new Set(Object.values(encounterScenes)).size).toBe(8);
  expect(portraitFamily.base).toBe('/storybook/veil-square-portrait.webp');
  for(const [kind,url]of Object.entries(encounterScenes))expect(assetPaths['scene-'+kind]).toBe(url);
  expect(Object.values(assetPaths).some(p=>/irina-photo|affection|irina-portrait\./.test(p))).toBe(false);
 });
 it('keeps each action art mapped throughout its sequence, fades only, and never substitutes an unrelated fallback',()=>{
  const s=initialStory(),a=cast.find(a=>a.id==='irina')!;s.x=a.x;s.y=a.y;
  for(const kind of Object.keys(encounterScenes)){
   const e=createEncounter(s,a,kind)!;
   expect(portraitStage(e).blend).toBe(0);e.elapsed=3;expect(portraitStage(e).blend).toBe(1);
   expect(activePortrait(e,new Map()).url).toBe(encounterScenes[kind as keyof typeof encounterScenes]);
   e.elapsed=e.duration;expect(portraitStage(e).blend).toBe(0);
  }
 });
});
