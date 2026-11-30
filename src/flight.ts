export function wingPose(phase: number, spread: number, glide = false) {
  const b = Math.max(0, Math.min(1, spread));
  const stroke = glide ? 0.04 : Math.sin(phase) * 0.64;
  return {
    shoulderZ: -1.24 * (1 - b) + stroke * b,
    elbowY:
      1.65 * (1 - b) +
      (glide ? 0.12 : 0.12 + Math.sin(phase - 0.25) * 0.08) * b,
    wristZ: -0.12 * (1 - b) + (glide ? 0 : Math.sin(phase - 0.4) * 0.18) * b,
    twist: glide ? 0.03 : Math.sin(phase - 0.6) * 0.11,
    fan: b * (glide ? 0.85 : 0.65 + Math.sin(phase) * 0.12),
  };
}
export const wingDebug: Record<string, unknown> = {};
export const wristBridge = {
  start: -0.07,
  end: 0.16,
  firstPrimary: 0.02,
  primaryStep: 0.012,
};
export function smoothSpread(current: number, flying: boolean, dt: number) {
  return (
    current +
    ((flying ? 1 : 0) - current) * (1 - Math.exp(-Math.min(dt, 0.1) * 8))
  );
}
export function localFlightAttitude(
  vx: number,
  vz: number,
  yaw: number,
  previousYaw: number,
  dt: number,
) {
  const forward = vx * Math.sin(yaw) + vz * Math.cos(yaw);
  const turn =
    Math.atan2(Math.sin(yaw - previousYaw), Math.cos(yaw - previousYaw)) /
    Math.max(dt, 0.016);
  return {
    pitch: 0.15 + Math.min(0.75, Math.abs(forward) * 0.14),
    bank: Math.max(-0.3, Math.min(0.3, -turn * 0.045)),
  };
}

export type BodyPose = { yaw: number; pitch: number; bank: number };
export const angleDelta = (to: number, from: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Yaw is world-up; pitch and bank are local (Three Euler YXZ). */
export function advanceBodyPose(
  p: BodyPose,
  vx: number,
  vz: number,
  desiredYaw: number,
  flying: boolean,
  dt: number,
): BodyPose {
  const h = Math.max(0, Math.min(dt, 0.1));
  const speed = Math.hypot(vx, vz);
  const target = flying && speed < 0.18 ? p.yaw : desiredYaw;
  const delta = angleDelta(target, p.yaw);
  const rate = flying ? 3 : 6;
  const turn = Math.max(
    -rate * h,
    Math.min(rate * h, delta * (1 - Math.exp(-h * 10))),
  );
  const yaw = p.yaw + turn;
  const bankTarget =
    flying && speed > 0.3 && Math.abs(delta) > 0.025
      ? Math.max(-0.22, Math.min(0.22, (-turn / Math.max(h, 0.0001)) * 0.075))
      : 0;
  const pitchTarget = flying ? 0.15 + Math.min(0.68, speed * 0.126) : 0;
  return {
    yaw,
    pitch: p.pitch + (pitchTarget - p.pitch) * (1 - Math.exp(-h * 7)),
    bank: p.bank + (bankTarget - p.bank) * (1 - Math.exp(-h * 6)),
  };
}
