import { describe, it, expect } from "vitest";
import { frameWorld } from "./camera";
describe("painted garden camera", () => {
  it("never shows outside the painting at edges or maximum photo zoom-out", () => {
    for (const [w, h] of [
      [1440, 900],
      [390, 844],
      [3840, 1080],
    ])
      for (const requested of [0.45, 0.72, 1.5])
        for (const [x, y] of [
          [-900, -500],
          [0, 1800],
          [3600, 0],
          [4900, 2500],
        ]) {
          const v = frameWorld(w, h, requested, x, y);
          expect(w / 2 - v.x * v.zoom).toBeLessThanOrEqual(0.0001);
          expect(h * 0.55 - v.y * v.zoom).toBeLessThanOrEqual(0.0001);
          expect(w / 2 + (3600 - v.x) * v.zoom).toBeGreaterThanOrEqual(
            w - 0.0001,
          );
          expect(h * 0.55 + (1800 - v.y) * v.zoom).toBeGreaterThanOrEqual(
            h - 0.0001,
          );
        }
  });
});
