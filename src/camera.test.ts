import { describe, it, expect } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { freeCameraRotation } from "./camera";
describe("independent free camera continuity", () => {
  it("keeps the same actual look direction when changing from follow at any orbit angle", () => {
    for (const angle of [-2.3, -0.8, 0, 0.8, 2.5])
      for (const pitch of [0.1, 0.5, 1.2]) {
        const camera = new PerspectiveCamera();
        camera.rotation.order = "YXZ";
        const rotation = freeCameraRotation(angle, pitch);
        camera.rotation.set(rotation.x, rotation.y, 0, "YXZ");
        const actual = camera.getWorldDirection(new Vector3());
        const expected = new Vector3(
          -Math.sin(angle),
          -Math.sin(pitch),
          -Math.cos(angle),
        ).normalize();
        expect(actual.distanceTo(expected)).toBeLessThan(1e-8);
      }
  });
});
