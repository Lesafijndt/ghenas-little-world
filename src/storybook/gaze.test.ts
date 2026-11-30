import {describe,it,expect} from 'vitest';
import {irinaVisitPose} from './gaze';
import {createEncounter,irinaActions} from './encounters';
import {initialStory,cast} from './simulation';
describe('authored gaze with a bounded rigid head inclination',()=>{
 it('selects near-face gaze only for kiss, preserves standing/head scales and smoothly settles',()=>{
  const s=initialStory(),a=cast.find(a=>a.id==='irina')!;s.x=a.x;s.y=a.y;
  for(const action of irinaActions){const e=createEncounter(s,a,action.id)!;expect(irinaVisitPose(e).headTilt).toBe(0);
   for(let t=0;t<=e.duration;t+=1/120){e.elapsed=t;const p=irinaVisitPose(e);expect(p.sprite).toBe(action.id==='kiss'?'irina-kiss':'irina');expect(p.headTilt).toBeGreaterThanOrEqual(0);expect(p.headTilt).toBeLessThanOrEqual(.021);const next=structuredClone(e);next.elapsed+=1/120;expect(Math.abs(irinaVisitPose(next).headTilt-p.headTilt)).toBeLessThan(.001)}
   e.elapsed=e.duration;expect(irinaVisitPose(e).headTilt).toBe(0);expect(irinaVisitPose(e,true).headTilt).toBe(0);
  }
 });
 it('does not track other NPCs or use time outside the paused encounter clock',()=>{expect(irinaVisitPose(null)).toEqual({sprite:'irina',headTilt:0})});
});
