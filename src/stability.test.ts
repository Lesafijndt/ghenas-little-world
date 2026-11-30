import { describe, it, expect } from "vitest";
import { Euler, Vector3 } from "three";
import { advanceBodyPose, angleDelta } from "./flight";
import { crestFeather, crestLengths } from "./Crest";
describe("stable local flight pose", () => {
  it("rotates pitch with heading rather than the world", () => {
    const up = new Vector3(0, 1, 0).applyEuler(
      new Euler(0.8, Math.PI / 2, 0, "YXZ"),
    );
    expect(up.x).toBeGreaterThan(0.7);
    expect(Math.abs(up.z)).toBeLessThan(0.001);
  });
  for (const fps of [30, 60, 120])
    it(`bounds steering and settles at ${fps}Hz`, () => {
      let p = { yaw: 3.1, pitch: 0, bank: 0 };
      for (const target of [
        -3.1,
        Math.PI / 2,
        -Math.PI / 4,
        Math.PI * 0.75,
        0,
      ]) {
        for (let i = 0; i < fps * 3; i++) {
          const next = advanceBodyPose(
            p,
            Math.sin(target) * 5.4,
            Math.cos(target) * 5.4,
            target,
            true,
            1 / fps,
          );
          expect(Math.abs(angleDelta(next.yaw, p.yaw))).toBeLessThanOrEqual(
            3 / fps + 0.00001,
          );
          expect(Math.abs(next.bank)).toBeLessThanOrEqual(0.22);
          expect(next.pitch).toBeLessThan(0.84);
          expect(Object.values(next).every(Number.isFinite)).toBe(true);
          p = next;
        }
        expect(Math.abs(angleDelta(target, p.yaw))).toBeLessThan(0.001);
        expect(Math.abs(p.bank)).toBeLessThan(0.001);
      }
      const held = advanceBodyPose(p, 0.001, -0.001, 2, true, 1 / fps);
      expect(held.yaw).toBe(p.yaw);
      for (let i = 0; i < fps * 3; i++)
        p = advanceBodyPose(p, 0, 0, p.yaw, false, 1 / fps);
      expect(Math.abs(p.pitch)).toBeLessThan(0.001);
      expect(Math.abs(p.bank)).toBeLessThan(0.001);
    });
  it("straight ascent, glide and descent keep one heading at all frame rates", () => {
    const results = [30, 60, 120].map((fps) => {
      let p = { yaw: 0.7, pitch: 0, bank: 0 };
      for (let stage = 0; stage < 3; stage++)
        for (let i = 0; i < fps; i++) {
          p = advanceBodyPose(
            p,
            Math.sin(0.7) * 5.4,
            Math.cos(0.7) * 5.4,
            0.7,
            true,
            1 / fps,
          );
          expect(p.yaw).toBe(0.7);
          expect(p.bank).toBe(0);
        }
      return p;
    });
    expect(results[0].pitch).toBeCloseTo(results[2].pitch, 8);
  });
  it("has finite feather vanes, pointed attached bases, and bounded length", () => {
    crestLengths.forEach((length, i) => {
      const g = crestFeather(length, i),
        a = g.getAttribute("position");
      g.computeBoundingBox();
      expect(g.boundingBox!.max.y).toBeCloseTo(length);
      let maxWidth = 0;
      for (let row = 0; row <= 20; row++)
        maxWidth = Math.max(maxWidth, a.getX(row * 3 + 2) - a.getX(row * 3));
      expect(maxWidth).toBeGreaterThan(0.018);
      expect(maxWidth).toBeLessThan(0.044);
      expect(a.getZ(61)).toBeLessThan(-0.28);
      expect(a.getY(61) - a.getY(58)).toBeLessThan(a.getY(4) - a.getY(1));
      expect(length).toBeLessThan(0.5);
      for (let j = 0; j < a.count; j++)
        expect(Number.isFinite(a.getX(j))).toBe(true);
      expect(a.getX(0)).toBe(a.getX(2));
      g.dispose();
    });
  });
});
