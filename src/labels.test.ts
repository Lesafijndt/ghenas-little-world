import { it, expect } from "vitest";
import { placeNameLabel, type NameRect } from "./labels";
it("separates nearby names without leaving the readable viewport band", () => {
  const used: NameRect[] = [];
  for (let i = 0; i < 6; i++) {
    const r = placeNameLabel(
      { x: 200, y: 180, width: 65, height: 20 },
      used,
      112,
      500,
    );
    for (const o of used)
      expect(Math.abs(r.y - o.y)).toBeGreaterThanOrEqual(24);
    expect(r.y).toBeGreaterThanOrEqual(112);
    expect(r.y).toBeLessThanOrEqual(500);
    used.push(r);
  }
});
