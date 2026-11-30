export type HeadPoseId = "front" | "left-three-quarter" | "right-three-quarter" | "left-profile" | "right-profile" | "down-left" | "down-right" | "closed";
export type LookPoint = { x: number; y: number };
export type AttentionTarget = LookPoint & { id: string; kind?: string };
export type HumanMotionInput = {
  position: LookPoint;
  head: LookPoint;
  action?: AttentionTarget | null;
  birds?: AttentionTarget[];
  chore?: "read" | "wash" | "rock" | "phone" | null;
  choreTarget?: LookPoint;
  seated?: boolean;
  seatTime?: number;
  moving?: boolean;
};
export type HumanMotionState = {
  clock: number;
  attentionId: string;
  priority: "action" | "bird" | "chore" | "idle";
  headYaw: number;
  headPitch: number;
  headRoll: number;
  gazePoseId: HeadPoseId;
  previousPoseId: HeadPoseId;
  poseBlend: number;
  candidatePoseId: HeadPoseId;
  candidateAge: number;
  seatLean: number;
  handGesture: number;
  weightShift: number;
  breath: number;
  blinkFactor: number;
  blinkStartedAt: number;
  nextBlinkAt: number;
  pendingPoseId: HeadPoseId | null;
  turnSwapAt: number;
  lastTurnBlinkAt: number;
  lastPoseAt: number;
};
export const initialHumanMotion = (): HumanMotionState => ({
  clock: 0, attentionId: "idle", priority: "idle", headYaw: 0, headPitch: 0, headRoll: 0,
  gazePoseId: "front", previousPoseId: "front", poseBlend: 1,
  candidatePoseId: "front", candidateAge: 0, seatLean: 0, handGesture: 0, weightShift: 0, breath: 0, blinkFactor: 0, blinkStartedAt: -10, nextBlinkAt: 5.6, pendingPoseId: null, turnSwapAt: 0, lastTurnBlinkAt: -10, lastPoseAt: -1,
});
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const q = clamp(x, 0, 1); return q * q * (3 - 2 * q); };
const approach = (a: number, b: number, dt: number, rate: number, maxSpeed: number) =>
  a + clamp((b - a) * (1 - Math.exp(-dt * rate)), -maxSpeed * dt, maxSpeed * dt);

export function attentionTarget(input: HumanMotionInput, clock: number, reduced = false) {
  if (input.action) return { ...input.action, priority: "action" as const };
  const bird = [...(input.birds || [])]
    .filter(b => Math.min(Math.hypot(b.x-input.position.x,b.y-input.position.y),Math.hypot(b.x-input.head.x,b.y-input.head.y)) < 330)
    .sort((a, b) => Math.hypot(a.x-input.position.x,a.y-input.position.y)-Math.hypot(b.x-input.position.x,b.y-input.position.y))[0];
  if (bird) return { ...bird, priority: "bird" as const };
  if (input.chore && input.choreTarget) {
    const glance = !reduced && ["read", "phone"].includes(input.chore) && clock % 19 > 15.7 && clock % 19 < 17.6;
    return { id: input.chore, priority: "chore" as const,
      x: glance ? input.head.x + 80 : input.choreTarget.x,
      y: glance ? input.head.y - 15 : input.choreTarget.y };
  }
  // Authored long, smooth dwells; no frame-time randomness or synchronized head snapping.
  const phase = reduced ? 0 : clock / 13;
  return { id: "idle", priority: "idle" as const,
    x: input.head.x + Math.sin(phase) * 190 + Math.sin(phase * .37) * 70,
    y: input.head.y + (reduced ? 0 : Math.sin(phase * .61 + 1) * 35) };
}
function authoredPose(yaw:number,pitch:number,current:HeadPoseId):HeadPoseId{
 // Separate entry/exit bands prevent camera/hand micro-motion from changing paintings.
 const downward=pitch>.24||pitch>.16&&(current==='down-left'||current==='down-right');
 if(downward){if(current==='down-right'&&yaw>-.16)return 'down-right';if(current==='down-left'&&yaw<.16)return 'down-left';return yaw<0?'down-left':'down-right';}
 if(yaw<-.84||current==='left-profile'&&yaw<-.66)return 'left-profile';
 if(yaw>.84||current==='right-profile'&&yaw>.66)return 'right-profile';
 if(yaw<-.27||current==='left-three-quarter'&&yaw<-.14)return 'left-three-quarter';
 if(yaw>.27||current==='right-three-quarter'&&yaw>.14)return 'right-three-quarter';
 return 'front';
}
/** Mutates a small simulation record only. A paused/zero tick changes nothing. */
export function advanceHumanMotion(state: HumanMotionState, dt: number, input: HumanMotionInput, options: { paused?: boolean; reduced?: boolean } = {}) {
  if (options.paused || dt <= 0 || !Number.isFinite(dt)) return;
  const h = Math.min(.1, dt), reduced = !!options.reduced;
  if (!reduced) state.clock += h;
  const target = attentionTarget(input, state.clock, reduced);
  state.attentionId = target.id;
  state.priority = target.priority;
  const dx = target.x - input.head.x, dy = target.y - input.head.y;
  const yaw = clamp(Math.atan2(dx, 125), -1.05, 1.05);
  const pitch = clamp(Math.atan2(dy, Math.hypot(dx, 125)) * .75, -.25, .52);
  state.headYaw = reduced ? yaw : approach(state.headYaw, yaw, h, 3.4, .92);
  state.headPitch = reduced ? pitch : approach(state.headPitch, pitch, h, 3.8, .68);
  const side=smooth((state.headYaw+.18)/.36);
  const left=-clamp(state.headPitch*.15,-.08,.08),right=clamp(state.headPitch*1.1,-.12,.38);
  const roll=left+(right-left)*side;
  state.headRoll=reduced?roll:approach(state.headRoll,roll,h,4,.45);
  // Regular blinks and turn blinks share a refractory period, avoiding repeated closures.
  if (!reduced && state.clock >= state.nextBlinkAt) {
    if(state.clock-state.blinkStartedAt < 1.2) state.nextBlinkAt=state.blinkStartedAt+1.3;
    else {
      state.blinkStartedAt=state.nextBlinkAt;
      state.nextBlinkAt += 5.2 + (Math.sin(state.nextBlinkAt*.91)*.5+.5)*1.6;
    }
  }
  const pose = authoredPose(state.headYaw, state.headPitch, state.gazePoseId);
  if(pose !== state.candidatePoseId){state.candidatePoseId=pose;state.candidateAge=0;}
  else if(!reduced) state.candidateAge+=h;
  const switchPose=(next:HeadPoseId)=>{state.previousPoseId=state.gazePoseId;state.gazePoseId=next;state.lastPoseAt=state.clock;state.pendingPoseId=null;};
  if(state.pendingPoseId && pose !== state.pendingPoseId) state.pendingPoseId=null;
  if(state.pendingPoseId && state.clock >= state.turnSwapAt) switchPose(state.pendingPoseId);
  if(pose !== state.gazePoseId && !state.pendingPoseId && (reduced || state.candidateAge>.35 && state.clock-state.lastPoseAt>.7)){
    const yawOf=(id:HeadPoseId)=>id==='left-profile'?-1:id==='right-profile'?1:id==='left-three-quarter'?-.5:id==='right-three-quarter'?.5:id==='down-left'?-.35:id==='down-right'?.35:0;
    const large=Math.abs(yawOf(pose)-yawOf(state.gazePoseId))>=.45;
    if(!reduced && large && state.clock-state.blinkStartedAt>1.1 && state.clock-state.lastTurnBlinkAt>1.1){
      state.blinkStartedAt=state.clock;state.lastTurnBlinkAt=state.clock;state.pendingPoseId=pose;state.turnSwapAt=state.clock+.045;
    }else switchPose(pose);
  }
  // Exactly one authored angle is visible. No opacity crossfade between different faces.
  state.poseBlend=1;
  state.blinkFactor=input.action?.kind==='nap'?1:reduced?0:blinkEnvelope(state.clock-state.blinkStartedAt);
  const seatPhase=(input.seatTime??state.clock)%12;
  const posture=seatPhase<2?0:seatPhase<3.4?-.028*smooth((seatPhase-2)/1.4):seatPhase<6?-.028:seatPhase<7.6?-.028+.063*smooth((seatPhase-6)/1.6):seatPhase<10?.035:.035*(1-smooth((seatPhase-10)/2));
  const seat=input.seated&&!input.action?posture:0;
  const adjustPhase = (state.clock % 12) / 12;
  const hand = !input.action && adjustPhase > .82 ? Math.sin((adjustPhase - .82) / .18 * Math.PI * 2) * .024 : 0;
  const shiftPhase = (state.clock % 23) / 23;
  const weight = !input.seated && !input.moving && !input.action && shiftPhase > .76 ? Math.sin((shiftPhase - .76) / .24 * Math.PI * 2) * .6 : 0;
  state.seatLean = reduced ? 0 : approach(state.seatLean, seat, h, 3, .04);
  state.handGesture = reduced ? 0 : approach(state.handGesture, hand, h, 8, .12);
  state.weightShift = reduced ? 0 : approach(state.weightShift, weight, h, 3, .65);
  state.breath = reduced ? 0 : Math.sin(state.clock * 1.45) * .0013;
}

/** A 140ms close/hold/open gesture, independent of the authored head angle. */
export function blinkEnvelope(elapsed:number) {
  if(elapsed < 0 || elapsed >= .14) return 0;
  return elapsed < .045 ? smooth(elapsed/.045) : elapsed < .075 ? 1 : 1-smooth((elapsed-.075)/.065);
}


/** The down-right atlas art looks left; use the right-facing art with a bounded neck inclination. */
export function authoredHeadRotation(state:Pick<HumanMotionState,"headRoll">){return state.headRoll;}

