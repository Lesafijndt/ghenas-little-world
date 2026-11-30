import { describe, it, expect } from "vitest";
import { motionPose, windPose, butterflyPose, wrapCaption } from "./motion";
import { assetPaths } from "./render";
describe("bounded living illustration poses", () => {
  it("loads drawn scenes without actual-photo UI fallback", () => {
    expect(assetPaths.portrait).toBe("/storybook/veil-square-portrait.webp");
    expect(Object.values(assetPaths).some(p => /irina-photo|affection/.test(p))).toBe(false);
  });
  it("keeps species motion finite, bounded and independent of frame sampling", () => {
    for (const id of [
      "ghena",
      "huigi",
      "riki",
      "hen1",
      "cucosane",
      "totosha",
      "hedgehog",
      "irina",
    ])
      for (let t = 0; t < 60; t += 0.17) {
        const p = motionPose(id, t, 30, 1);
        expect(
          Object.values(p).every(
            (v) => typeof v === "boolean" || Number.isFinite(v),
          ),
        ).toBe(true);
        expect(Math.abs(p.head)).toBeLessThan(0.3);
        expect(Math.abs(p.tail)).toBeLessThanOrEqual(0.2);
        expect(Math.abs(p.breath)).toBeLessThan(0.002);
        for (const fps of [30, 60, 120])
          expect(
            motionPose(id, Math.round(t * fps) / fps, 30, 1).tail,
          ).toBeGreaterThanOrEqual(-0.2);
      }
  });
  it("gives distinct peck/crow/wag/snuffle reactions rather than a common rigid wobble", () => {
    const sample = (id: string) =>
      Array.from({ length: 100 }, (_, i) => motionPose(id, i * 0.1));
    expect(Math.max(...sample("hen1").map((p) => p.head))).toBeGreaterThan(
      0.14,
    );
    expect(Math.min(...sample("cucosane").map((p) => p.head))).toBeLessThan(
      -0.08,
    );
    expect(Math.max(...sample("riki").map((p) => p.tail))).toBeGreaterThan(0.1);
    expect(motionPose("huigi", 2, 0, 1)).not.toEqual(
      motionPose("huigi", 2, 0, 0),
    );
  });
  it("wraps card captions without overflow", () => {
    const lines = wrapCaption(
      "Хорошо расправить крылья рядом со своим человеком и снова успокоиться.",
      80,
      (s) => s.length * 7,
      2,
    );
    expect(lines).toHaveLength(2);
    expect(lines.every((s) => s.length * 7 <= 80)).toBe(true);
    expect(lines[1]).toContain("…");
  });
  it("freezes all procedural movement with reduced motion and returns the same pose for paused time", () => {
    const p = motionPose("riki", 3, 30, 1, true);
    expect(p).toEqual({
      head: 0,
      tail: 0,
      feet: 0,
      breath: 0,
      blink: false,
      gesture: 0,
    });
    expect(motionPose("hen1", 4)).toEqual(motionPose("hen1", 4));
    expect(windPose(2, "wind", true)).toEqual({ sway: 0, gust: 0 });
    expect(butterflyPose(1, 2, true)).toEqual(butterflyPose(1, 20, true));
  });
});
