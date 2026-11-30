import type { Sim } from "./simulation";
import { groundHeight } from "./landscape";
import { birdClearance } from "./dimensions";
export type ActorPose = {
  name: string;
  kind: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
};
export const actors = new Map<string, ActorPose>();
export function nearbyActor(s: { x: number; z: number }) {
  return [...actors.values()]
    .filter((a) => a.kind !== "hen" && Math.hypot(a.x - s.x, a.z - s.z) < 2.8)
    .sort(
      (a, b) =>
        Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z),
    )[0];
}
export type Affection = "scratch" | "kiss" | "hand";
export type Visit = {
  kind: Affection;
  elapsed: number;
  origin: { x: number; y: number; z: number; yaw: number };
  human: ActorPose;
};
export const visit: { current: Visit | null } = { current: null };
export const visitDuration = 7;
const ease = (v: number) => {
  v = Math.max(0, Math.min(1, v));
  return v * v * (3 - 2 * v);
};
export function visitPose(kind: Affection, t: number) {
  const offer = ease(t / 0.7) * (1 - ease((t - 5.6) / 1.4)),
    settled = t >= 1.5 && t < 5.2;
  const palm: [number, number, number] = [
    kind === "kiss" ? -0.025 : -0.13,
    kind === "kiss" ? 1.265 : 1.01,
    kind === "kiss" ? 0.145 : 0.34,
  ];
  const reach =
    kind === "scratch"
      ? ease((t - 1.05) / 0.5) * (1 - ease((t - 4.65) / 0.55))
      : 0;
  const right: [number, number, number] = [
    0.195 + (-0.13 - 0.195) * reach,
    0.86 + (1.205 + Math.sin(t * 9) * 0.007 - 0.86) * reach,
    0.12 + (0.24 - 0.12) * reach,
  ];
  const kiss =
    kind === "kiss" ? ease((t - 2) / 0.6) * (1 - ease((t - 3.4) / 0.6)) : 0;
  return {
    palm,
    right,
    offer,
    settled,
    headTilt: kiss * 0.2 + (kind === "scratch" ? 0.08 : 0),
    headForward: kiss * 0.035,
    phase: t < 1.5 ? "approach" : t < 5.2 ? "settle" : "return",
  };
}
export function localToWorld(h: ActorPose, p: readonly number[]) {
  return {
    x: h.x + Math.cos(h.yaw) * p[0] + Math.sin(h.yaw) * p[2],
    y: h.y + p[1],
    z: h.z - Math.sin(h.yaw) * p[0] + Math.cos(h.yaw) * p[2],
  };
}
export function beginVisit(s: Sim, h: ActorPose | undefined, kind: Affection) {
  if (
    !h ||
    h.name !== "Irina" ||
    s.flying ||
    Math.abs(s.y - h.y) > 1.65 ||
    Math.hypot(s.x - h.x, s.z - h.z) > 1.65 ||
    visit.current
  )
    return false;
  const human = { ...h, yaw: Math.atan2(s.x - h.x, s.z - h.z) };
  visit.current = {
    kind,
    elapsed: 0,
    origin: { x: s.x, y: s.y, z: s.z, yaw: s.yaw },
    human,
  };
  s.vx = s.vy = s.vz = 0;
  return true;
}
export function endVisit(s: Sim) {
  if (!visit.current) return;
  s.flying = s.y > groundHeight(s.x, s.z) + birdClearance + 0.03;
  s.perched = false;
  s.action = "idle";
  s.actionTime = 0;
  visit.current = null;
}
export function updateVisit(s: Sim, dt: number) {
  const v = visit.current;
  if (!v) return false;
  v.elapsed += dt;
  s.elapsed += dt;
  s.time = (s.time + dt / 90) % 24;
  const p = visitPose(v.kind, v.elapsed),
    anchor = localToWorld(v.human, p.palm);
  anchor.y += birdClearance;
  let mix =
    v.elapsed < 1.5
      ? ease(v.elapsed / 1.5)
      : v.elapsed > 5.2
        ? 1 - ease((v.elapsed - 5.2) / 1.8)
        : 1;
  const old = { x: s.x, y: s.y, z: s.z };
  s.x = v.origin.x + (anchor.x - v.origin.x) * mix;
  s.z = v.origin.z + (anchor.z - v.origin.z) * mix;
  s.y =
    v.origin.y + (anchor.y - v.origin.y) * mix + Math.sin(mix * Math.PI) * 0.12;
  s.vx = (s.x - old.x) / Math.max(dt, 0.001);
  s.vy = (s.y - old.y) / Math.max(dt, 0.001);
  s.vz = (s.z - old.z) / Math.max(dt, 0.001);
  s.yaw = p.phase === "return" ? Math.atan2(s.vx, s.vz) : v.human.yaw + Math.PI;
  s.flying = !p.settled;
  s.perched = p.settled;
  s.action = p.settled
    ? v.kind === "scratch"
      ? "scritches"
      : v.kind === "kiss"
        ? "kiss"
        : "hand"
    : "fly";
  s.actionTime = 0.1;
  if (v.elapsed >= visitDuration) {
    Object.assign(s, v.origin, {
      vx: 0,
      vy: 0,
      vz: 0,
      flying: false,
      perched: false,
      action: "happy",
      actionTime: 2,
    });
    visit.current = null;
  }
  return true;
}
export function saveableSim(s: Sim): Sim {
  return visit.current
    ? {
        ...s,
        ...visit.current.origin,
        vx: 0,
        vy: 0,
        vz: 0,
        flying: false,
        perched: false,
      }
    : s;
}
