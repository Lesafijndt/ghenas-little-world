import { describe, it, expect } from "vitest";
import { hasReservedModifier } from "./input";
import { initialStory, stepStory } from "./simulation";
describe("browser shortcuts stay outside gameplay", () => {
  it.each(["Control", "Meta", "Alt", "AltGraph"])("recognizes %s alone before any command", key => {
    expect(hasReservedModifier({key, ctrlKey:false, metaKey:false, altKey:false})).toBe(true);
  });
  it.each(["ctrlKey", "metaKey", "altKey"] as const)("ignores all commands with %s, including reserved browser shortcuts", modifier => {
    for(const key of ["w","q"," ","e","c","f","Escape","Tab"])
      expect(hasReservedModifier({key, ctrlKey:false, metaKey:false, altKey:false,[modifier]:true})).toBe(true);
  });
  it("allows unmodified movement and Shift commands", () => {
    for(const key of ["w","q","Shift","C"]) expect(hasReservedModifier({key,ctrlKey:false,metaKey:false,altKey:false})).toBe(false);
  });
  it("descends with Q only; a stale Control token cannot affect flight or perch", () => {
    const coast=initialStory();coast.height=180;const control=structuredClone(coast),descend=structuredClone(coast);
    for(let i=0;i<60;i++){stepStory(coast,new Set(),1/60);stepStory(control,new Set(["control"]),1/60);stepStory(descend,new Set(["q"]),1/60)}
    expect(control.height).toBeCloseTo(coast.height,8);expect(descend.height).toBeLessThan(coast.height-80);
    const perch=initialStory();perch.action="perch";perch.actionUntil=20;stepStory(perch,new Set(["control"]),1/60);expect(perch.action).toBe("perch");expect(perch.height).toBe(100);
  });
});
