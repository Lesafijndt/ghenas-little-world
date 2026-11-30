import { storySizes, affectionAnchors } from "./dimensions";
import { assetPaths } from "./render";
import { describe, it, expect } from "vitest";
import {
  initialStory,
  stepStory,
  validateStory,
  canWalk,
  nearest,
  places,
  actorPose,
  actorSprite,
  cast,
} from "./simulation";
describe("storybook garden simulation", () => {
  it("accelerates, normalizes diagonal speed and settles after releasing keys", () => {
    const run = (keys: string[]) => {
      const s = initialStory();
      s.x = 900;
      s.y = 1400;
      for (let i = 0; i < 60; i++) stepStory(s, new Set(keys), 1 / 60);
      return s;
    };
    const straight = run(["d"]),
      diagonal = run(["d", "w"]);
    expect(Math.hypot(diagonal.vx, diagonal.vy)).toBeCloseTo(
      Math.hypot(straight.vx, straight.vy),
      5,
    );
    for (let i = 0; i < 120; i++) stepStory(straight, new Set(), 1 / 60);
    expect(Math.abs(straight.vx)).toBeLessThan(0.001);
  });
  it("flies over obstacles, descends, and restores a safe landing", () => {
    const s = initialStory();
    for (let i = 0; i < 120; i++) stepStory(s, new Set([" "]), 1 / 60);
    expect(s.height).toBeGreaterThan(250);
    s.x = 2260;
    s.y = 990;
    for (let i = 0; i < 240; i++) stepStory(s, new Set(["q"]), 1 / 60);
    expect(s.height).toBe(0);
    expect(canWalk(s.x, s.y)).toBe(true);
  });
  it("holds a perch and releases it once on an intentional descent", () => {
    const s = initialStory();
    s.x = 1680;
    s.y = 780;
    s.height = 100;
    s.action = "perch";
    s.actionUntil = 15;
    for (let i = 0; i < 60; i++) stepStory(s, new Set(), 1 / 60);
    expect(s.height).toBe(100);
    stepStory(s, new Set(["q"]), 1 / 60);
    const h = s.height;
    stepStory(s, new Set(), 1 / 60);
    expect(s.height).toBeLessThan(h);
    expect(s.action).not.toBe("perch");
  });
  it("makes every authored location discoverable without a quest gate", () => {
    const s = initialStory();
    for (const p of places) {
      s.x = p.x;
      s.y = p.y;
      s.height = 20;
      stepStory(s, new Set(), 1 / 60);
    }
    expect(new Set(s.found).size).toBe(12);
    expect(s.completed).toBe(false);
  });
  it("only offers nearby encounters and retains stable Latin cat identities", () => {
    const s = initialStory();
    s.x = 3160;
    s.y = 1080;
    expect(nearest(s)?.id).toBe("irina");
    s.x = 3000;
    s.y = 1600;
    expect(nearest(s)).toBeUndefined();
    expect(cast.filter((a) => a.kind === "cat").map((a) => a.name)).toEqual([
      "Huigi",
      "Silvestru",
      "Ksiusha",
      "Niunea",
      "Kesha",
      "Suzi",
      "Felix",
      "Серый гость",
    ]);
  });
  it("keeps Totosha a background observer and gives newcomers distinct nearby meetings", () => {
    const s = initialStory(),
      t = cast.find((a) => a.id === "totosha")!;
    s.x = t.x;
    s.y = t.y;
    expect(nearest(s)?.id).toBe("totosha");
    stepStory(s, new Set(), 1 / 60);
    expect(s.met).toContain("totosha");
    for (const id of ["suzi", "felix", "cucosane", "hedgehog"]) {
      const a = cast.find((a) => a.id === id)!;
      const pose = actorPose(a, s.elapsed);
      s.x = pose.x;
      s.y = pose.y;
      expect(nearest(s)?.id).toBe(id);
    }
    const h = cast.find((a) => a.id === "hedgehog")!;
    expect(actorPose(h, 10).x).not.toBe(actorPose(h, 40).x);
    const rainy = actorPose(h, 10, "rain");
    expect(rainy.mood).toBe("quiet");
    expect(Number.isFinite(rainy.x)).toBe(true);
  });
  it("assigns Cucosane a separate house, never adds a car, and cycles Huigi's funny pose", () => {
    expect(assetPaths.house).toContain("rooster-house");
    expect(Object.values(assetPaths).some((p) => /car|vehicle/.test(p))).toBe(
      false,
    );
    const h = cast.find((a) => a.id === "huigi")!;
    expect(
      Array.from({ length: 52 }, (_, i) => actorSprite(h, i)).some(
        (id) => id === "huigi-funny",
      ),
    ).toBe(true);
  });
  it("keeps cockatiel, wings and person sizes plausible and anchors on the actual right palm", () => {
    expect(storySizes.birdGround / storySizes.human).toBeCloseTo(0.15);
    expect((storySizes.birdGround * 1.5) / storySizes.human).toBeLessThan(0.24);
    expect((storySizes.birdFlight * 1.5) / storySizes.human).toBeGreaterThan(
      0.25,
    );
    expect((storySizes.birdFlight * 1.5) / storySizes.human).toBeLessThan(0.3);
    expect(affectionAnchors.hand.x).toBeCloseTo(112);
    expect(affectionAnchors.hand.y).toBeCloseTo(-275.1);
    expect(affectionAnchors.kiss.y).toBeLessThan(affectionAnchors.hand.y);
  });
  it("keeps seated characters planted and standing paths continuous across old 9-second phase boundaries", () => {
    for (const id of [
      "silvestru",
      "ksiusha",
      "kesha",
      "suzi",
      "felix",
      "grey",
    ]) {
      const a = cast.find((a) => a.id === id)!;
      for (const t of [0, 8.999, 9, 18, 35]) {
        const p = actorPose(a, t);
        expect(p.x).toBe(a.x);
        expect(p.y).toBe(a.y);
        expect(p.direction).toBe(1);
      }
    }
    for (const a of cast)
      for (const boundary of [9, 18, 24, 27, 36, 45]) {
        const before = actorPose(a, boundary - 0.0001),
          after = actorPose(a, boundary + 0.0001);
        expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(
          0.02,
        );
      }
  });
  it("validates untrusted separate saves, filters IDs, clears momentum/actions and preserves flight height", () => {
    expect(() => validateStory({ version: 1, x: Infinity, y: 1000 })).toThrow();
    expect(() => validateStory({ version: 8, x: 1000, y: 1000 })).toThrow();
    const s = validateStory({
      ...initialStory(),
      x: 900,
      y: 1200,
      height: 80,
      vx: 900,
      action: "kiss",
      found: ["porch", "unknown"],
      met: ["irina", "unknown"],
    });
    expect(s.vx).toBe(0);
    expect(s.action).toBe("idle");
    expect(s.height).toBe(80);
    expect(s.found).toEqual(["porch"]);
    expect(s.met).toEqual(["irina"]);
  });
});
