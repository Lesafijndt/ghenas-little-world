import { describe, it, expect } from "vitest";
import {
  dimensions,
  birdClearance,
  benchScale,
  tableScale,
  bowlScale,
} from "./dimensions";
import {
  initialSim,
  saveData,
  validateSave,
  defaults,
  perches,
  step,
  roofs,
} from "./simulation";
import { groundHeight } from "./landscape";

describe("metre-scale characters and contact surfaces", () => {
  it("keeps adult, bird, pet and furniture proportions within the declared estimates", () => {
    expect(
      dimensions.human.height / dimensions.bird.standingHeight,
    ).toBeGreaterThan(6);
    expect(dimensions.cat.shoulder).toBeLessThan(dimensions.dog.shoulder);
    expect(dimensions.bird.length).toBeGreaterThanOrEqual(0.3);
    expect(dimensions.bird.length).toBeLessThanOrEqual(0.33);
    // Contact heights are measured from the actual authored mesh bounds.
    expect(0.99 * benchScale).toBeCloseTo(0.45);
    expect(1.185 * tableScale).toBeCloseTo(0.74);
    expect(3.26 * bowlScale).toBeCloseTo(0.24);
    expect(2.64 * dimensions.architecture.cottageYScale).toBeCloseTo(2.05);
    expect((0.39 + 0.17 - 0.09) * dimensions.bird.modelScale).toBeCloseTo(
      birdClearance,
    );
  });
  it("migrates legacy ground, furniture, branch and roof saves without hovering", () => {
    const raw = saveData(initialSim(), defaults, "Clear");
    raw.version = 1;
    Object.assign(raw.sim, { x: 0, y: 0.45, z: 5 });
    expect(validateSave(raw).sim.y).toBe(birdClearance);
    const legacy = [4.1, 0.94 + groundHeight(9, -6) + 0.45, 2.69, 1.62];
    perches.forEach((p, i) => {
      Object.assign(raw.sim, { x: p.x, z: p.z, y: legacy[i] });
      const restored = validateSave(raw).sim;
      expect(restored.perched).toBe(true);
      expect(restored.y).toBe(p.y);
    });
    Object.assign(raw.sim, { x: 9, z: -12, y: 6.45 });
    expect(validateSave(raw).sim.y).toBe(roofs[0].height);
  });
  it("roundtrips current low bird positions and rejects below-ground or nonfinite saves", () => {
    const raw = saveData(initialSim(), defaults, "Clear");
    expect(raw.version).toBe(2);
    expect(validateSave(raw).sim.y).toBe(birdClearance);
    for (const y of [0, -1, NaN, Infinity]) {
      raw.sim.y = y;
      expect(() => validateSave(raw)).toThrow();
    }
  });
  it("lands at the measured foot clearance on ground and every resized perch", () => {
    const s = initialSim();
    Object.assign(s, { y: 0.8, flying: true, vy: -2 });
    for (let i = 0; i < 120; i++) step(s, new Set(["q"]), 1 / 60, 0);
    expect(s.y - birdClearance).toBeCloseTo(groundHeight(s.x, s.z));
    for (const p of perches) {
      Object.assign(s, {
        ...p,
        y: p.y + 0.2,
        vy: -1,
        flying: true,
        perched: false,
      });
      for (let i = 0; i < 40; i++) step(s, new Set(["q"]), 1 / 60, 0);
      expect(s.perched).toBe(true);
      expect(s.y).toBe(p.y);
    }
  });
});

it("keeps the raised adult clothing neckline below the unchanged chin without scaling stature", () => {
  expect(dimensions.human.height).toBe(1.67);
  const exposed = dimensions.human.chinLevel - dimensions.human.neckline;
  expect(exposed).toBeGreaterThanOrEqual(0.08);
  expect(exposed).toBeLessThanOrEqual(0.1);
});
