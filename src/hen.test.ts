import { describe, it, expect } from "vitest";
import { henPose, henAnatomy, henLegSides, henToes } from "./Hen";
import { nameRu, messages } from "./ru";
import { dimensions } from "./dimensions";
describe("hens and original cat names", () => {
  it("uses a metre-scale biped hen with three forward toes per leg and a short fan", () => {
    expect(henLegSides).toEqual([-1, 1]);
    expect(henToes).toEqual([-1, 0, 1]);
    expect(henAnatomy.headTop * dimensions.hen.modelScale).toBeGreaterThan(
      0.35,
    );
    expect(henAnatomy.headTop * dimensions.hen.modelScale).toBeLessThan(0.45);
    expect(henAnatomy.tailLength * dimensions.hen.modelScale).toBeLessThan(
      0.13,
    );
  });
  it("alternates lifted feet, keeps planted toes above ground and stops at rest", () => {
    for (let t = 0; t < 10; t += 0.017) {
      const p = henPose(t, false, true);
      expect(p.left.z).toBeCloseTo(-p.right.z);
      expect(Math.min(p.left.y, p.right.y)).toBe(0);
      expect(p.left.y).toBeGreaterThanOrEqual(0);
      expect(p.right.y).toBeGreaterThanOrEqual(0);
      expect(p.peck).toBeGreaterThanOrEqual(0);
      expect(p.peck).toBeLessThanOrEqual(2.2);
    }
    expect(henPose(2, true, false)).toEqual({
      left: { y: 0, z: 0 },
      right: { y: 0, z: 0 },
      peck: 0,
      bob: 0,
    });
  });
  it("brings the pecking beak close to the soil without passing through it", () => {
    const angle = henPose(Math.PI / 6, false, true).peck;
    const tip = 0.62 - 0.13 + 0.405 * Math.cos(angle) - 0.295 * Math.sin(angle);
    expect(tip * 0.36).toBeGreaterThanOrEqual(0);
    expect(tip * 0.36).toBeLessThan(0.012);
  });
  it("keeps exact Latin cat names in labels and mentions without changing other names", () => {
    for (const name of ["Huigi", "Silvestru", "Ksiusha", "Niunea", "Kesha"])
      expect(nameRu(name)).toBe(name);
    expect(nameRu("Ghena")).toBe("Гена");
    expect(nameRu("Irina")).toBe("Ирина");
    expect(nameRu("Riki")).toBe("Рики");
    const visible = Object.values(messages).join(" ");
    for (const old of ["Хуиги", "Сильвестру", "Ксюша", "Нюня", "Кеша"])
      expect(visible).not.toContain(old);
  });
});
