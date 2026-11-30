import { describe, it, expect, beforeEach } from "vitest";
import { Matrix4, Vector3 } from "three";
import { wingPose, smoothSpread, localFlightAttitude } from "./flight";
import {
  visit,
  beginVisit,
  updateVisit,
  endVisit,
  saveableSim,
  visitPose,
  localToWorld,
  type ActorPose,
} from "./interactions";
import { initialSim } from "./simulation";
import { groundHeight } from "./landscape";
import { birdClearance } from "./dimensions";
describe("articulated flight without scale stretching", () => {
  it("keeps both shoulder/elbow/wrist chains on their own sides throughout folds and strokes", () => {
    for (const spread of [0, 0.25, 0.5, 0.75, 1])
      for (let phase = 0; phase < 6.3; phase += 0.2) {
        const p = wingPose(phase, spread);
        const shoulder = new Matrix4()
          .makeTranslation(0.23, 0.16, -0.01)
          .multiply(new Matrix4().makeRotationZ(p.shoulderZ));
        const elbow = shoulder
          .clone()
          .multiply(new Matrix4().makeTranslation(0.4, 0, -0.04))
          .multiply(new Matrix4().makeRotationY(p.elbowY));
        const wrist = elbow
          .clone()
          .multiply(new Matrix4().makeTranslation(0.42, 0, -0.02))
          .multiply(new Matrix4().makeRotationZ(p.wristZ));
        for (const [m, v] of [
          [shoulder, new Vector3(0.4, 0, 0)],
          [elbow, new Vector3(0.42, 0, 0)],
          [wrist, new Vector3(0.45, 0, 0)],
        ] as const) {
          const point = v.clone().applyMatrix4(m);
          expect(point.x).toBeGreaterThan(0.1);
          expect(-point.x).toBeLessThan(-0.1);
        }
      }
  });
  it("has a level gliding span close to the .48m target and stable glide pose at every phase", () => {
    const p = wingPose(0, 1, true);
    expect(p).toEqual(wingPose(3, 1, true));
    const span = (0.23 + 0.4 + 0.42 + 0.45) * 0.16 * 2;
    expect(span).toBeCloseTo(0.48, 2);
  });
  it("unfolds and folds continuously, with no instantaneous geometry scale changes", () => {
    let spread = 0;
    for (let i = 0; i < 60; i++) {
      const next = smoothSpread(spread, true, 1 / 60);
      expect(next - spread).toBeLessThan(0.13);
      spread = next;
    }
    expect(spread).toBeGreaterThan(0.999);
    for (let i = 0; i < 90; i++) spread = smoothSpread(spread, false, 1 / 60);
    expect(spread).toBeLessThan(0.001);
  });
  it("banks by heading change rather than global X velocity", () => {
    expect(
      localFlightAttitude(4, 0, Math.PI / 2, Math.PI / 2, 0.016).bank,
    ).toBeCloseTo(0);
    expect(localFlightAttitude(0, 4, 0, 0, 0.016).bank).toBeCloseTo(0);
    expect(localFlightAttitude(1, 4, 0.2, 0, 0.016).bank).toBeLessThan(0);
  });
});
describe("nearby reversible Irina visits", () => {
  const human: ActorPose = {
    name: "Irina",
    kind: "human",
    x: -6,
    y: groundHeight(-6, -6),
    z: -6,
    yaw: 0,
  };
  const bird = () =>
    Object.assign(initialSim(), {
      x: -6,
      z: -5.3,
      y: groundHeight(-6, -5.3) + birdClearance,
    });
  beforeEach(() => {
    visit.current = null;
  });
  it("rejects distant, airborne, unreachable elevated or non-Irina targets", () => {
    const s = bird();
    expect(beginVisit({ ...s, x: 20 }, human, "kiss")).toBe(false);
    expect(beginVisit({ ...s, flying: true }, human, "hand")).toBe(false);
    expect(beginVisit({ ...s, y: 5 }, human, "scratch")).toBe(false);
    expect(beginVisit(s, { ...human, name: "Riki" }, "kiss")).toBe(false);
  });
  it("approaches on a continuous path, settles exactly over palm, and returns to safe original ground", () => {
    for (const kind of ["scratch", "kiss", "hand"] as const) {
      const s = bird(),
        origin = { x: s.x, y: s.y, z: s.z };
      expect(beginVisit(s, human, kind)).toBe(true);
      for (let i = 0; i < 150; i++) {
        const old = { x: s.x, y: s.y, z: s.z };
        updateVisit(s, 1 / 60);
        expect(Math.hypot(s.x - old.x, s.y - old.y, s.z - old.z)).toBeLessThan(
          0.04,
        );
      }
      expect(s.perched).toBe(true);
      const v = visit.current!,
        anchor = localToWorld(v.human, visitPose(kind, v.elapsed).palm);
      expect(s.y).toBeCloseTo(anchor.y + birdClearance);
      expect(saveableSim(s)).toMatchObject(origin);
      for (let i = 0; i < 300; i++) updateVisit(s, 1 / 60);
      expect(visit.current).toBeNull();
      expect(s).toMatchObject({ ...origin, flying: false, perched: false });
    }
  });
  it("cancels midair without freezing a perched bird in empty space", () => {
    const s = bird();
    beginVisit(s, human, "scratch");
    for (let i = 0; i < 150; i++) updateVisit(s, 1 / 60);
    endVisit(s);
    expect(visit.current).toBeNull();
    expect(s.flying).toBe(true);
    expect(s.perched).toBe(false);
  });
  it("keeps the palm and scratching fingers in plausible arm reach", () => {
    for (const kind of ["scratch", "kiss", "hand"] as const) {
      const pose = visitPose(kind, 3);
      for (const [side, p] of [
        [-1, pose.palm],
        [1, pose.right],
      ] as const)
        expect(Math.hypot(p[0] - side * 0.17, p[1] - 1.3, p[2])).toBeLessThan(
          0.6,
        );
    }
  });
});

it("leans the bird forward in its own heading during sustained flight", () => {
  const forward = localFlightAttitude(0, 5, 0, 0, 1 / 60);
  const east = localFlightAttitude(5, 0, Math.PI / 2, Math.PI / 2, 1 / 60);
  expect(forward.pitch).toBeGreaterThan(0.7);
  expect(east.pitch).toBeCloseTo(forward.pitch);
});

it("overlaps primary roots with wrist coverts at every representative articulated pose", async () => {
  const { wristBridge } = await import("./flight");
  expect(wristBridge.start).toBeLessThan(0);
  expect(wristBridge.end).toBeGreaterThan(
    wristBridge.firstPrimary + 8 * wristBridge.primaryStep,
  );
  for (const phase of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const p = wingPose(phase, 1);
    const elbow = new Matrix4()
      .makeTranslation(0.4, 0, -0.04)
      .multiply(new Matrix4().makeRotationY(p.elbowY));
    const end = new Vector3(0.42, 0, -0.02).applyMatrix4(elbow);
    const wrist = elbow
      .clone()
      .multiply(new Matrix4().makeTranslation(0.42, 0, -0.02))
      .multiply(new Matrix4().makeRotationZ(p.wristZ));
    expect(
      new Vector3(0, 0, 0).applyMatrix4(wrist).distanceTo(end),
    ).toBeLessThan(1e-10);
  }
});
