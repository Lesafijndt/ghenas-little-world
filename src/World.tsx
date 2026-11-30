import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { Bird } from "./Bird";
import { Companion as Animal } from "./Companions";
import {
  DetailedCottage,
  GardenBoundary,
  GardenFurniture,
} from "./Architecture";
import { BroadleafTree, Meadow, Cornfield, Hedgerow } from "./Vegetation";
import { Terrain } from "./Terrain";
import { AmbientDetails } from "./AmbientDetails";
import { Environment } from "./Environment";
import { keys, sim, useGame } from "./store";
import { step } from "./simulation";
import { cast } from "./cast";
import { NameLabels } from "./NameLabels";
import { visit, updateVisit, endVisit } from "./interactions";
import { freeCameraRotation, cameraDebug } from "./camera";
export const cameraOrbit = { angle: -0.12, pitch: 0.16, distance: 1.55 };
function Garden() {
  const human = useGame((s) => s.human);
  return (
    <>
      <Terrain />
      <DetailedCottage />
      <GardenBoundary />
      <GardenFurniture />
      <AmbientDetails />
      {[
        [-10, -5, 1.25],
        [18, -18, 1.25],
        [20, 19, 1.1],
        [-13, -20, 1.1],
        [18, -1, 0.75],
      ].map(([x, z, size], i) => (
        <BroadleafTree key={i} x={x} z={z} size={size} seed={i * 17 + 5} />
      ))}
      {/* Low distant tree belts, as in the field references, rather than rounded hills. */}
      {Array.from({ length: 24 }, (_, i) => (
        <BroadleafTree
          key={"belt" + i}
          x={-85 + i * 7.5}
          z={-54 - Math.sin(i) * 5}
          size={0.7 + (i % 5) * 0.19}
          seed={i * 23 + 60}
          distant
        />
      ))}
      <Hedgerow />
      <Meadow />
      <Cornfield />
      {cast
        .filter((c) => human || c.kind !== "human")
        .map((c) => (
          <Animal
            key={c.name}
            kind={c.kind}
            index={c.index}
            position={c.home}
          />
        ))}
      {[0, 1, 2].map((i) => (
        <Animal
          key={"hen" + i}
          kind="hen"
          index={i}
          position={[11 + i * 1.5, 0, 16]}
        />
      ))}
      <Bird />
      <NameLabels />
    </>
  );
}
function Controller() {
  const { camera, gl } = useThree();
  const focus = useRef(new T.Vector3());
  useEffect(() => {
    let drag = false,
      lastX = 0,
      lastY = 0;
    const down = (e: PointerEvent) => {
      drag = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      cameraOrbit.angle -= (e.clientX - lastX) * 0.006;
      cameraOrbit.pitch = T.MathUtils.clamp(
        cameraOrbit.pitch + (e.clientY - lastY) * 0.004,
        0.1,
        1.35,
      );
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = () => {
      drag = false;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraOrbit.distance = T.MathUtils.clamp(
        cameraOrbit.distance + e.deltaY * 0.008,
        0.45,
        18,
      );
    };
    gl.domElement.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    gl.domElement.addEventListener("wheel", wheel, { passive: false });
    return () => {
      gl.domElement.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      gl.domElement.removeEventListener("wheel", wheel);
    };
  }, [gl]);
  useFrame((_, dt) => {
    const s = useGame.getState();
    if (
      s.started &&
      !s.panel &&
      !s.photo &&
      (s.camera !== 3 || visit.current)
    ) {
      // Preserve real-time speed on slower GPUs while collision uses small steps.
      let remaining = Math.min(dt, 0.25);
      while (remaining > 0) {
        const slice = Math.min(remaining, 1 / 60);
        if (
          visit.current &&
          ["w", "a", "s", "d", " ", "q", "h"].some((k) => keys.has(k))
        )
          endVisit(sim);
        if (!updateVisit(sim, slice)) step(sim, keys, slice, cameraOrbit.angle);
        remaining -= slice;
      }
    }
    if (s.camera === 3) {
      if (!s.panel && !s.photo) {
        const forward = new T.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new T.Vector3().crossVectors(forward, camera.up);
        const speed = dt * 7;
        if (keys.has("w")) camera.position.addScaledVector(forward, speed);
        if (keys.has("s")) camera.position.addScaledVector(forward, -speed);
        if (keys.has("a")) camera.position.addScaledVector(right, -speed);
        if (keys.has("d")) camera.position.addScaledVector(right, speed);
        if (keys.has(" ")) camera.position.y += speed;
        if (keys.has("q")) camera.position.y -= speed;
      }
      camera.rotation.order = "YXZ";
      const rotation = freeCameraRotation(cameraOrbit.angle, cameraOrbit.pitch);
      camera.rotation.y = rotation.y;
      camera.rotation.x = rotation.x;
      return;
    }
    focus.current.set(sim.x, sim.y + (s.camera === 1 ? 0.065 : 0.13), sim.z);
    const distance =
      s.camera === 1 ? 0.7 : s.camera === 2 ? 15 : cameraOrbit.distance;
    const pitch = s.camera === 2 ? 1.3 : cameraOrbit.pitch;
    const target = focus.current
      .clone()
      .add(
        new T.Vector3(
          Math.sin(cameraOrbit.angle) * distance,
          Math.sin(pitch) * distance,
          Math.cos(cameraOrbit.angle) * distance,
        ),
      );
    if (target.z < -8 && Math.abs(target.x - 9) < 5 && target.y < 5.3)
      target.y = 5.5;
    // Match the bird's translation before smoothing orbit changes: at metre scale
    // a one-metre chase lag can put a fast bird behind a close follow camera.
    if (s.started && !s.panel && !s.photo)
      camera.position.addScaledVector(
        new T.Vector3(sim.vx, sim.vy, sim.vz),
        dt,
      );
    camera.position.lerp(target, 1 - Math.exp(-dt * 5));
    camera.lookAt(focus.current);
    camera.updateMatrixWorld();
    const ndc = new T.Vector3(sim.x, sim.y + 0.08, sim.z).project(camera);
    cameraDebug.birdNdc = { x: ndc.x, y: ndc.y, z: ndc.z };
    cameraDebug.followDistance = camera.position.distanceTo(focus.current);
  }, -2);
  return null;
}
export function World() {
  const quality = useGame((s) => s.quality);
  return (
    <Canvas
      shadows={quality !== "low"}
      dpr={quality === "high" ? [1, 1.5] : 1}
      camera={{ position: [-1, 3.2, 13.5], fov: 54, near: 0.015, far: 500 }}
      gl={{
        antialias: true,
        preserveDrawingBuffer: true,
        toneMapping: T.ACESFilmicToneMapping,
      }}
    >
      <Environment />
      <Garden />
      <Controller />
    </Canvas>
  );
}
