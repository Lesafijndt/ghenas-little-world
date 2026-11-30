import { describe,it,expect } from 'vitest';
import { initialHumanMotion,advanceHumanMotion,attentionTarget,authoredHeadRotation,type HumanMotionInput } from './humanMotion';
const base:HumanMotionInput={position:{x:1000,y:1000},head:{x:1000,y:640}};
describe('Irina stable attention and authored human motion controller',()=>{
 it('prioritizes an encounter, then a nearby bird, then an activity, then idle points',()=>{
  const input={...base,action:{id:'ghena',x:1100,y:700},birds:[{id:'totosha',x:1010,y:1000}],chore:'wash' as const,choreTarget:{x:1150,y:900}};
  expect(attentionTarget(input,4).priority).toBe('action');input.action=null as any;
  expect(attentionTarget(input,4).id).toBe('totosha');input.birds=[];
  expect(attentionTarget(input,4).priority).toBe('chore');input.chore=null as any;
  expect(attentionTarget(input,4).priority).toBe('idle');
 });
 it('notices birds beside the feet and birds beside the head without watching a distant bird',()=>{
  for(const y of [1000,640])expect(attentionTarget({...base,birds:[{id:'ghena',x:1020,y}]},0).priority).toBe('bird');
  expect(attentionTarget({...base,birds:[{id:'totosha',x:1800,y:640}]},0).priority).toBe('idle');
 });
 it('keeps reversals bounded without head spins or per-frame randomness',()=>{
  const s=initialHumanMotion();let oldYaw=0,oldPitch=0;
  for(let i=0;i<1800;i++){
   const input={...base,action:{id:'ghena',x:i<700?1400:600,y:i<1000?900:500}};
   advanceHumanMotion(s,1/60,input);
   expect(Math.abs(s.headYaw-oldYaw)).toBeLessThanOrEqual(.92/60+1e-10);
   expect(Math.abs(s.headPitch-oldPitch)).toBeLessThanOrEqual(.68/60+1e-10);
   expect(Math.abs(s.headYaw)).toBeLessThanOrEqual(1.05);expect(s.headPitch).toBeGreaterThanOrEqual(-.25);expect(s.headPitch).toBeLessThanOrEqual(.52);
   oldYaw=s.headYaw;oldPitch=s.headPitch;
  }
  expect(s.gazePoseId).toBe('left-profile');
 });
 it('settles consistently at 30/60/120fps for a moving bird and seated posture',()=>{
  const out=[30,60,120].map(fps=>{const s=initialHumanMotion();for(let i=0;i<fps*28;i++){const t=i/fps;advanceHumanMotion(s,1/fps,{...base,seated:true,birds:[{id:'ghena',x:1000+Math.sin(t*.4)*180,y:780}]})}return s});
  for(const s of out){expect(Math.abs(s.headYaw-out[2].headYaw)).toBeLessThan(.015);expect(Math.abs(s.headPitch-out[2].headPitch)).toBeLessThan(.01);expect(Math.abs(s.seatLean)).toBeLessThan(.0351);expect(s.weightShift).toBe(0)}
 });
 it('freezes all state in pause/photo or zero ticks, including pose crossfades',()=>{
  const s=initialHumanMotion();advanceHumanMotion(s,.1,{...base,action:{id:'ghena',x:1200,y:800}});const before=structuredClone(s);
  advanceHumanMotion(s,1,{...base},{paused:true});expect(s).toEqual(before);
  advanceHumanMotion(s,0,{...base});expect(s).toEqual(before);
 });
 it('uses stable authored looks with reduced motion and disables idle/posture/hand oscillation',()=>{
  const s=initialHumanMotion(),input={...base,chore:'read' as const,choreTarget:{x:970,y:800},seated:true};
  for(let i=0;i<120;i++)advanceHumanMotion(s,1/60,input,{reduced:true});
  expect(s.clock).toBe(0);expect(s.gazePoseId).toBe('down-left');
  expect([s.seatLean,s.handGesture,s.weightShift,s.breath]).toEqual([0,0,0,0]);expect(s.poseBlend).toBe(1);
 });
 it('briefly glances up from a book or phone and returns to the same point',()=>{
  const input={...base,chore:'phone' as const,choreTarget:{x:1010,y:750}};
  expect(attentionTarget(input,10).y).toBe(750);expect(attentionTarget(input,16).y).toBe(625);expect(attentionTarget(input,18).y).toBe(750);
  expect(attentionTarget(input,16,true).y).toBe(750);
 });
 it('holds full attention during affection without unrelated foot shifts or seated swaying',()=>{
  const s=initialHumanMotion();for(let i=0;i<1800;i++)advanceHumanMotion(s,1/60,{...base,seated:true,action:{id:'ghena',kind:'scratch',x:1112,y:725}});
  expect(s.priority).toBe('action');expect(s.gazePoseId).toBe('down-right');expect(s.seatLean).toBe(0);expect(s.weightShift).toBe(0);expect(s.handGesture).toBe(0);
 });
});

describe('matching eyelids stay independent of head direction',()=>{
 it('blinks while looking down without forcing frontal head art',()=>{
  const s=initialHumanMotion();let blinked=false;
  for(let i=0;i<900;i++){advanceHumanMotion(s,1/120,{...base,action:{id:'ghena',kind:'scratch',x:1112,y:725}});if(s.clock>1&&s.blinkFactor>.2){blinked=true;expect(s.gazePoseId).toBe('down-right');expect(s.headYaw).toBeGreaterThan(.5)}}
  expect(blinked).toBe(true);
 });
 it('keeps a turned sleeping gaze, and disables automatic blinking for reduced motion',()=>{
  const s=initialHumanMotion();for(let i=0;i<180;i++)advanceHumanMotion(s,1/60,{...base,action:{id:'ghena',kind:'nap',x:600,y:640}});
  expect(s.gazePoseId).toBe('left-profile');expect(s.blinkFactor).toBe(1);
  for(let i=0;i<300;i++)advanceHumanMotion(s,1/60,{...base},{reduced:true});expect(s.blinkFactor).toBe(0);
 });
});


describe('single-head keypose turns',()=>{
 it('switches a large turn at matching-lid closure and never crossfades two head angles',()=>{
  const s=initialHumanMotion();let changed=false;
  for(let i=0;i<240;i++){const before=s.gazePoseId;advanceHumanMotion(s,1/120,{...base,action:{id:'ghena',x:1400,y:640}});
    expect(s.poseBlend).toBe(1);
    if(s.gazePoseId!==before&&s.lastTurnBlinkAt>0&&s.clock-s.lastTurnBlinkAt<.12){changed=true;expect(s.blinkFactor).toBeGreaterThan(.9)}
  }
  expect(changed).toBe(true);expect(s.gazePoseId).toBe('right-profile');
 });
 it('enforces a minimum pose dwell and turn-blink refractory interval on continuous steering',()=>{
  const s=initialHumanMotion();let previous=s.gazePoseId,lastChange=-1,lastBlink=-10;
  for(let i=0;i<2400;i++){const oldBlink=s.lastTurnBlinkAt;advanceHumanMotion(s,1/120,{...base,birds:[{id:'ghena',x:1000+Math.sin(i/120*1.8)*290,y:640}]});
    if(previous!==s.gazePoseId){expect(s.clock-lastChange).toBeGreaterThanOrEqual(.18-1e-9);lastChange=s.clock;previous=s.gazePoseId}
    if(s.lastTurnBlinkAt!==oldBlink){expect(s.lastTurnBlinkAt-lastBlink).toBeGreaterThan(1.1);lastBlink=s.lastTurnBlinkAt}
  }
 });
});

describe('attention follows the real hand bird rather than the misleading down-left painting',()=>{
 it('tracks the approach from the left, then settles on the right hand with a clockwise downward inclination',()=>{
  const s=initialHumanMotion();for(let i=0;i<180;i++)advanceHumanMotion(s,1/60,{...base,action:{id:'ghena',kind:'hand',x:960,y:1000}});
  expect(s.headYaw).toBeLessThan(0);
  for(let i=0;i<240;i++)advanceHumanMotion(s,1/60,{...base,action:{id:'ghena',kind:'hand',x:1112,y:725}});
  expect(s.headYaw).toBeGreaterThan(.7);expect(s.gazePoseId).toBe('down-right');expect(authoredHeadRotation(s)).toBeGreaterThan(.25);expect(authoredHeadRotation(s)).toBeLessThanOrEqual(.38);
 });
 it('keeps hand gaze fixed for all contact ticks and preserves it exactly in pause/photo',()=>{
  const s=initialHumanMotion(),input={...base,action:{id:'ghena',kind:'feed',x:1112,y:725}};
  for(let i=0;i<1200;i++){advanceHumanMotion(s,1/120,input);if(i>240){expect(s.gazePoseId).toBe('down-right');expect(authoredHeadRotation(s)).toBeGreaterThan(0)}}
  const before=structuredClone(s);advanceHumanMotion(s,1,input,{paused:true});expect(s).toEqual(before);
 });
});

describe('continuous orientation and contact hysteresis',()=>{
 it('bounds every rotation step even when the authored pose thresholds are crossed',()=>{
  const s=initialHumanMotion();let before=0;
  for(let i=0;i<2400;i++){const t=i/120;advanceHumanMotion(s,1/120,{...base,action:{id:'ghena',kind:'hand',x:1120,y:640+34+Math.sin(t*5)*18}});expect(Math.abs(s.headRoll-before)).toBeLessThanOrEqual(.45/120+1e-10);before=s.headRoll;}
 });
 it('holds one target-facing contact painting for20seconds despite small hand/head jitter, with finite smooth roll',()=>{
  const s=initialHumanMotion();for(let i=0;i<360;i++)advanceHumanMotion(s,1/120,{...base,action:{id:'ghena',kind:'hand',x:1112,y:725}});
  const pose=s.gazePoseId;for(let i=0;i<2400;i++){advanceHumanMotion(s,1/120,{...base,action:{id:'ghena',kind:'hand',x:1112+Math.sin(i*.09)*3,y:725+Math.cos(i*.08)*3}});expect(s.gazePoseId).toBe(pose);expect(Number.isFinite(s.headRoll)).toBe(true);expect(s.headRoll).toBeGreaterThan(.25)}
 });
});

describe('reduced motion retains stable bounded orientation',()=>{
 it('keeps the same roll and clock under unchanged reduced-motion attention',()=>{
  const s=initialHumanMotion(),input={...base,action:{id:'ghena',kind:'hand',x:1112,y:725}};advanceHumanMotion(s,.1,input,{reduced:true});const before=structuredClone(s);
  for(let i=0;i<120;i++)advanceHumanMotion(s,1/60,input,{reduced:true});expect(s).toEqual(before);
 });
});
