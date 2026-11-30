import { describe, it, expect } from "vitest";
import { Vector3 } from "three";
import { makeCockatielBeak } from "./beakGeometry";
describe("compact connected cockatiel bill", () => {
  it("keeps the upper bill under head scale and roots it inside the cere", () => {
    const { upper, lower } = makeCockatielBeak();
    upper.computeBoundingBox();
    lower.computeBoundingBox();
    const u = upper.boundingBox!,
      l = lower.boundingBox!;
    expect(u.max.z).toBeLessThan(0.29);
    expect(u.min.y).toBeGreaterThan(-0.12);
    expect(u.max.x - u.min.x).toBeLessThan(0.115);
    expect(u.min.z).toBeLessThan(0.2);
    expect(l.max.y - l.min.y).toBeLessThan((u.max.y - u.min.y) * 0.4);
    expect(l.max.z).toBeLessThan(u.max.z);
    expect(u.intersectsBox(l)).toBe(true);
  });
  it("attaches the tiny lower mandible to the upper instead of leaving a separate sphere", () => {
    const { upper, lower } = makeCockatielBeak();
    const a = upper.getAttribute("position"),
      b = lower.getAttribute("position");
    let distance = Infinity;
    for (let i = 0; i < a.count; i++)
      for (let j = 0; j < b.count; j++)
        distance = Math.min(
          distance,
          new Vector3()
            .fromBufferAttribute(a, i)
            .distanceTo(new Vector3().fromBufferAttribute(b, j)),
        );
    expect(distance).toBeLessThan(0.008);
    for (const g of [upper, lower]) {
      expect([...g.getAttribute("position").array].every(Number.isFinite)).toBe(
        true,
      );
      expect(g.index!.count).toBeGreaterThan(100);
    }
  });
});
