import { birdClearance } from "./dimensions";
import { describe, it, expect } from "vitest";
import { groundHeight, pathWear, trackCenter, cottage } from "./landscape";
import {
  canOccupy,
  initialSim,
  step,
  validateSave,
  saveData,
  defaults,
  roofs,
} from "./simulation";
describe("authored reference garden and physical alignment", () => {
  it("keeps rutted tracks lower than their meadow shoulders and blends worn edges", () => {
    for (const z of [-15, 0, 15]) {
      const wheel = trackCenter(z) + 0.82;
      expect(pathWear(wheel, z)).toBeGreaterThan(0.8);
      expect(groundHeight(wheel, z)).toBeLessThan(groundHeight(wheel + 1.8, z));
    }
    expect(groundHeight(0, 5)).toBe(0);
    expect(groundHeight(18, 4)).toBeGreaterThan(0.1);
  });
  it("uses the rebuilt cottage footprint and retains walkable ground at the old house", () => {
    expect(canOccupy(cottage.x, cottage.z, 0.45)).toBe(false);
    expect(canOccupy(cottage.x, cottage.z, 7)).toBe(true);
    expect(canOccupy(0, -13, 0.45)).toBe(true);
    expect(roofs[0].minX).toBeLessThan(cottage.x - 4);
  });
  it("blocks masonry, allows the open side gate and allows flight over walls", () => {
    expect(canOccupy(-16, 0, 0.7)).toBe(false);
    expect(canOccupy(-16, 7, 0.7)).toBe(true);
    expect(canOccupy(-16, 0, 4)).toBe(true);
    const bird = initialSim();
    Object.assign(bird, { x: -17.5, z: 7 });
    for (let i = 0; i < 100; i++) step(bird, new Set(["d"]), 1 / 60, 0);
    expect(bird.x).toBeGreaterThan(-15.5);
  });
  it("lands on sculpted ground and lifts old ground-level saves onto it", () => {
    const bird = initialSim();
    Object.assign(bird, { x: 18, z: 4, y: 2, flying: true, vy: -2 });
    for (let i = 0; i < 180; i++) step(bird, new Set(["q"]), 1 / 60, 0);
    expect(bird.y).toBeCloseTo(groundHeight(18, 4) + birdClearance, 6);
    expect(bird.flying).toBe(false);
    const old = saveData(bird, defaults, "Clear");
    old.version = 1;
    old.sim.y = 0.45;
    const restored = validateSave(old).sim;
    expect(restored.y).toBeCloseTo(groundHeight(18, 4) + birdClearance, 6);
    expect(restored.flying).toBe(false);
  });
});

describe("landing on scaled boundary surfaces", () => {
  it("stops descending at wall and iron gate tops and roundtrips their perch state", () => {
    for (const [x, z] of [
      [-16, 0],
      [9, 22],
      [0, 22],
    ]) {
      const s = initialSim();
      Object.assign(s, { x, z, y: 4, vy: -2, flying: true });
      for (let i = 0; i < 180; i++) step(s, new Set(["q"]), 1 / 60, 0);
      expect(s.perched).toBe(true);
      expect(canOccupy(x, z, s.y)).toBe(true);
      const restored = validateSave(saveData(s, defaults, "Clear")).sim;
      expect(restored.perched).toBe(true);
      expect(restored.y).toBeCloseTo(s.y);
    }
  });
});
