import { describe, it, expect, afterEach } from "vitest";
import {
  initialStory,
  cast,
  actorPose,
  actorTime,
  validateStory,
  canWalk,
  quietNpcClocks,
} from "./simulation";
import {
  encounterActions,
  createEncounter,
  advanceEncounter,
  encounterProgress,
  memoryId,
  irinaActions,
} from "./encounters";
import { walkingEnabled } from "./routines";
afterEach(() => walkingEnabled.clear());
describe("gentle encounters and independent garden life", () => {
  it("offers eight distinct Irina sequences and at least three choices for every species", () => {
    expect(irinaActions).toHaveLength(8);
    for (const a of cast)
      expect(encounterActions(a.kind || "cat").length).toBeGreaterThanOrEqual(
        3,
      );
    expect(new Set(irinaActions.map((a) => a.id)).size).toBe(8);
  });
  it("gates proximity and landing, stages approach/contact/return, and cancels without teleporting", () => {
    const s = initialStory(),
      a = cast.find((a) => a.id === "irina")!;
    expect(createEncounter(s, a, "kiss")).toBeNull();
    s.x = a.x - 50;
    s.y = a.y;
    s.height = 30;
    expect(createEncounter(s, a, "kiss")).toBeNull();
    s.height = 0;
    const e = createEncounter(s, a, "kiss")!;
    const origin = { x: s.x, y: s.y };
    expect(encounterProgress(e).phase).toBe("approach");
    advanceEncounter(e, 0.1, false);
    expect(advanceEncounter(e, 0.1, true)).toBe("cancel");
    expect({ x: s.x, y: s.y }).toEqual(origin);
    for (let i = 0; i < 80; i++) advanceEncounter(e, 0.1, false);
    expect(e.elapsed).toBe(e.duration);
    expect(encounterProgress(e).phase).toBe("return");
    expect(memoryId(e)).toBe("irina:kiss");
  });
  it("freezes an engaged NPC clock, resumes continuously, and restores only safe persistent memories", () => {
    const s = initialStory(),
      a = cast.find((a) => a.id === "riki")!;
    s.elapsed = 15;
    const before = actorPose(a, actorTime(s, a.id));
    for (let i = 0; i < 100; i++) {
      s.elapsed += 0.02;
      s.npcDelays[a.id] = (s.npcDelays[a.id] || 0) + 0.02;
    }
    const after = actorPose(a, actorTime(s, a.id));
    expect(after.x).toBeCloseTo(before.x, 7);
    expect(after.y).toBeCloseTo(before.y, 7);
    const loaded = validateStory({
      ...s,
      memories: ["irina:kiss", "huigi:sun", "irina:invalid", "intruder:kiss"],
    });
    expect(loaded.memories).toEqual(["irina:kiss", "huigi:sun"]);
    expect(loaded.npcDelays).toEqual({});
  });
  it("slows independent NPC clocks continuously in rain/night without moving a held interaction backwards", () => {
    const s = initialStory();
    s.elapsed = 10;
    const before = actorTime(s, "riki");
    s.elapsed += 0.1;
    quietNpcClocks(s, 0.1, "rain", "irina");
    expect(actorTime(s, "riki") - before).toBeCloseTo(0.035);
    expect(s.npcDelays.irina).toBeUndefined();
    const at = actorTime(s, "riki");
    quietNpcClocks(s, 0, "rain");
    expect(actorTime(s, "riki")).toBe(at);
  });
  it("uses standing sprites only for continuous travel and keeps seated phases planted", () => {
    for (const a of cast.filter((a) => a.kind === "cat"))
      walkingEnabled.add(a.id);
    let travels = 0,
      meetings = 0;
    for (let t = 0; t < 180; t += 0.2)
      for (const a of cast) {
        const p = actorPose(a, t),
          next = actorPose(a, t + 0.001);
        expect(Math.hypot(next.x - p.x, next.y - p.y)).toBeLessThan(0.2);
        if (a.kind === "cat" && p.walkBlend === 0 && p.planted) {
          expect(Math.hypot(next.x - p.x, next.y - p.y)).toBeLessThan(0.001);
        }
        if (p.walkBlend > 0.5) travels++;
        if (p.socialTarget) {
          const b = cast.find((b) => b.id === p.socialTarget)!;
          const q = actorPose(b, t);
          if (Math.hypot(p.x - q.x, p.y - q.y) < 155) meetings++;
        }
        if (a.kind !== "background") expect(canWalk(p.x, p.y)).toBe(true);
      }
    expect(travels).toBeGreaterThan(100);
    expect(meetings).toBeGreaterThan(20);
  });
});
