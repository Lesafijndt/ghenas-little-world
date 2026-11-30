import { birdClearance } from "./dimensions";
import { roofs } from "./simulation";
import { describe, it, expect } from "vitest";
import {
  initialSim,
  step,
  canOccupy,
  perches,
  places,
  saveData,
  validateSave,
  defaults,
} from "./simulation";
import { validatePreferences } from "./preferences";
function advance(
  s: ReturnType<typeof initialSim>,
  keys: string[],
  seconds: number,
  angle = 0,
) {
  for (let i = 0; i < seconds * 60; i++) step(s, new Set(keys), 1 / 60, angle);
  return s;
}
describe("a small bird in a bounded garden", () => {
  it("accelerates camera-relative, runs faster and decelerates when released", () => {
    const walking = advance(initialSim(), ["w"], 1),
      running = advance(initialSim(), ["w", "shift"], 1);
    expect(running.z).toBeLessThan(walking.z);
    const rotated = advance(initialSim(), ["w"], 1, Math.PI / 2);
    expect(rotated.x).toBeLessThan(-1);
    expect(rotated.z).toBeCloseTo(5);
    advance(walking, [], 2);
    expect(Math.abs(walking.vz)).toBeLessThan(0.001);
  });
  it("flies up with Space, descends with Q and lands without falling through terrain", () => {
    const s = advance(initialSim(), [" "], 2);
    expect(s.flying).toBe(true);
    expect(s.y).toBeGreaterThan(5);
    advance(s, ["q"], 5);
    expect(s.y).toBe(birdClearance);
    expect(s.flying).toBe(false);
    expect(s.vy).toBe(0);
  });
  it("caps flight altitude and dt after tab suspension", () => {
    const s = advance(initialSim(), [" "], 10);
    expect(s.y).toBe(13);
    const before = s.x;
    step(s, new Set(["d"]), 100, 0);
    expect(s.x - before).toBeLessThan(0.3);
  });
  it("blocks cottage entry at ground level and allows flight above roof", () => {
    const s = initialSim();
    Object.assign(s, { x: 9, z: -7 });
    advance(s, ["w"], 5);
    expect(s.z).toBeGreaterThanOrEqual(-9);
    expect(canOccupy(9, -12, 0.45)).toBe(false);
    expect(canOccupy(9, -12, 7)).toBe(true);
  });
  it("prevents boundary escape and slides alongside obstacles", () => {
    const s = initialSim();
    Object.assign(s, { x: 22.8, z: 0 });
    advance(s, ["d", "w"], 3);
    expect(s.x).toBeLessThan(23);
    expect(s.z).toBeLessThan(0);
  });
  it("auto perches when softly descending onto all authored perches", () => {
    for (const p of perches) {
      const s = initialSim();
      Object.assign(s, { x: p.x, z: p.z, y: p.y + 0.2, flying: true, vy: -2 });
      advance(s, ["q"], 0.5);
      expect(s.perched).toBe(true);
      expect(s.y).toBe(p.y);
      expect(s.flying).toBe(false);
    }
  });
  it("lands on cottage roof rather than descending through it", () => {
    const s = initialSim();
    Object.assign(s, { x: 9, z: -12, y: 7, flying: true, vy: -2 });
    advance(s, ["q"], 1);
    expect(s.y).toBe(roofs[0].height);
    expect(s.perched).toBe(true);
  });
  it("discovers proximity moments once, across repeated steps", () => {
    const s = initialSim();
    for (const p of places) {
      Object.assign(s, { x: p.x, z: p.z });
      step(s, new Set(), 0.016, 0);
      step(s, new Set(), 0.016, 0);
    }
    expect(new Set(s.discovered).size).toBe(12);
    expect(s.discovered).toHaveLength(12);
  });
  it("advances bounded day time and deterministic subtle events", () => {
    const s = initialSim();
    s.time = 23.999;
    s.eventTimer = 0.01;
    step(s, new Set(), 0.05, 0);
    expect(s.time).toBeLessThan(24);
    expect(s.event).not.toBe("");
    expect(s.eventTimer).toBe(55);
  });
});
describe("local persistence validation", () => {
  it("roundtrips position, authored discoveries, colors and weather", () => {
    const s = initialSim();
    s.x = 4;
    s.discovered = ["pond", "seeds"];
    const loaded = validateSave(
      JSON.parse(
        JSON.stringify(saveData(s, { ...defaults, body: "#abcdef" }, "Rain")),
      ),
    );
    expect(loaded.sim.x).toBe(4);
    expect(loaded.sim.discovered).toEqual(["pond", "seeds"]);
    expect(loaded.style.body).toBe("#abcdef");
    expect(loaded.weather).toBe("Rain");
  });
  it("rejects malformed, nonfinite, out of bounds and incompatible saves", () => {
    for (const bad of [
      null,
      {},
      { version: 9 },
      {
        ...saveData(initialSim(), defaults, "Clear"),
        sim: { x: Infinity, y: 1, z: 1, time: 1, discovered: [] },
      },
      {
        ...saveData(initialSim(), defaults, "Clear"),
        sim: { x: 100, y: 1, z: 1, time: 1, discovered: [] },
      },
    ])
      expect(() => validateSave(bad)).toThrow();
  });
  it("sanitizes injected colors, unknown discoveries, sizes and weather", () => {
    const raw = saveData(initialSim(), defaults, "Clear");
    const v: any = structuredClone(raw);
    v.style.body = "url(https://outside.test)";
    v.style.tailSize = 100;
    v.sim.discovered = ["unknown", "pond"];
    v.weather = "Hail";
    const loaded = validateSave(v);
    expect(loaded.style.body).toBe(defaults.body);
    expect(loaded.style.tailSize).toBe(1);
    expect(loaded.sim.discovered).toEqual(["pond"]);
    expect(loaded.weather).toBe("Clear");
  });
  it("validates settings and independent volume limits", () => {
    expect(
      validatePreferences({
        quality: "impossible",
        volumes: [-1, 9, NaN, 0.3],
        muted: true,
        human: false,
      }),
    ).toEqual({
      quality: "high",
      volumes: [0, 1, 0.5, 0.3],
      muted: true,
      human: false,
      reduced: false,
    });
  });
});

describe("recovery from untrusted save positions", () => {
  it("rejects exact boundary corners and cottage/coop interiors", () => {
    for (const [x, y, z] of [
      [23, 0.45, 23],
      [9, 0.45, -12],
      [14, 0.45, 12],
    ]) {
      const raw = saveData(initialSim(), defaults, "Clear");
      Object.assign(raw.sim, { x, y, z });
      expect(() => validateSave(raw)).toThrow();
    }
  });
  it("reconstructs airborne motion and recognized perches without trusting injected state", () => {
    const raw = saveData(initialSim(), defaults, "Clear");
    Object.assign(raw.sim, { y: 8, flying: false, vx: 1000 });
    const restored = validateSave(raw).sim;
    expect(restored.flying).toBe(true);
    expect(restored.action).toBe("fly");
    expect(restored.vx).toBe(0);
    const p = perches[0];
    Object.assign(raw.sim, p);
    const perched = validateSave(raw).sim;
    expect(perched.perched).toBe(true);
    expect(perched.flying).toBe(false);
  });
});

it("lands safely on the coop roof and restores that perch", () => {
  const s = initialSim();
  Object.assign(s, { x: 14, z: 12, y: 4, flying: true, vy: -2 });
  advance(s, ["q"], 1);
  expect(s.y).toBe(roofs[1].height);
  expect(s.perched).toBe(true);
  const restored = validateSave(saveData(s, defaults, "Clear")).sim;
  expect(restored.perched).toBe(true);
  expect(restored.flying).toBe(false);
});
