import { describe, it, expect } from "vitest";
import { companionState } from "./behavior";
describe("gentle deterministic companion behavior", () => {
  it("keeps distinct personalities deterministic", () => {
    const home: [number, number, number] = [12, 0, 0];
    const a = companionState("cat", 0, 100, 12, false, { x: 0, z: 0 }, home);
    expect(a).toEqual(
      companionState("cat", 0, 100, 12, false, { x: 0, z: 0 }, home),
    );
    expect(a).not.toEqual(
      companionState("cat", 1, 100, 12, false, { x: 0, z: 0 }, home),
    );
  });
  it("shelters at night and in rain", () => {
    for (const kind of ["cat", "dog", "hen", "human"] as const) {
      expect(
        companionState(kind, 0, 50, 23, false, { x: 0, z: 0 }, [14, 0, 12])
          .mood,
      ).toBe("shelter");
      expect(
        companionState(kind, 0, 50, 12, true, { x: 0, z: 0 }, [14, 0, 12])
          .resting,
      ).toBe(true);
    }
  });
  it("investigates nearby bird without harm", () => {
    const v = companionState(
      "dog",
      0,
      40,
      12,
      false,
      { x: 12, z: 0 },
      [12, 0, 0],
    );
    expect(v.nearby).toBe(true);
    expect(v.mood).toBe("investigate");
    expect(Number.isFinite(v.yaw)).toBe(true);
  });
});
