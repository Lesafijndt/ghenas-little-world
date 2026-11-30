import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { blade, material, tube, loft } from "./art";
import { sim, useGame } from "./store";
import { wingPose, smoothSpread, wingDebug, wristBridge } from "./flight";
function FlightFeather({
  length,
  width,
  position,
  angle,
  color,
}: {
  length: number;
  width: number;
  position: [number, number, number];
  angle: number;
  color: string;
}) {
  const g = useMemo(() => {
    const g = blade(length, width, 0.015, 12);
    g.rotateZ(-Math.PI / 2);
    g.rotateX(Math.PI / 2);
    return g;
  }, [length, width]);
  const mat = useMemo(() => {
    const m = material("feather", color).clone();
    m.side = T.DoubleSide;
    return m;
  }, [color]);
  return (
    <mesh
      geometry={g}
      position={position}
      rotation={[0, angle, 0]}
      material={mat}
      castShadow
    />
  );
}
function FoldedFeather({ n, color }: { n: number; color: string }) {
  const geo = useMemo(() => {
    const g = blade(0.26 + n * 0.012, 0.075, 0.025, 10);
    g.rotateZ(Math.PI);
    return g;
  }, [n]);
  const mat = useMemo(() => {
    const m = material("feather", color).clone();
    m.side = T.DoubleSide;
    m.transparent = true;
    return m;
  }, [color]);
  return (
    <mesh
      geometry={geo}
      material={mat}
      position={[0.055 + n * 0.003, 0.06 - n * 0.007, 0.13 - n * 0.027]}
      rotation={[0.15, 1.42, 0.08]}
      castShadow
    />
  );
}
export function FlightWing({
  side,
  color,
  body,
}: {
  side: number;
  color: string;
  body: string;
}) {
  const shoulder = useRef<T.Group>(null),
    elbow = useRef<T.Group>(null),
    wrist = useRef<T.Group>(null),
    fan = useRef<T.Group>(null),
    spread = useRef(0),
    rig = useRef<T.Group>(null),
    folded = useRef<T.Group>(null);
  const cover = useMemo(
    () =>
      loft(
        [
          [0, -0.4, -0.14, 0.006, 0.015],
          [0.025, -0.25, -0.1, 0.045, 0.13],
          [0.04, -0.04, -0.03, 0.082, 0.19],
          [0, 0.13, 0.02, 0.065, 0.12],
          [0, 0.18, 0.025, 0.008, 0.02],
        ],
        24,
      ),
    [],
  );
  const featherMat = useMemo(() => material("feather", color).clone(), [color]);
  const coverMat = useMemo(() => {
    const m = material("feather", color).clone();
    m.transparent = true;
    return m;
  }, [color]);
  const shoulderGeo = useMemo(
    () =>
      tube(
        [
          [0, 0, 0],
          [0.21, 0.015, -0.02],
          [0.4, 0, -0.04],
        ],
        [0.095, 0.09, 0.055],
        14,
        12,
      ),
    [],
  );
  const armGeo = useMemo(
    () =>
      tube(
        [
          [0, 0, 0],
          [0.2, 0, -0.015],
          [0.42, 0, -0.02],
        ],
        [0.065, 0.075, 0.03],
        14,
        12,
      ),
    [],
  );
  const wristGeo = useMemo(
    () =>
      tube(
        [
          [wristBridge.start, 0, 0],
          [0.035, 0, -0.025],
          [wristBridge.end, -0.005, -0.06],
        ],
        [0.045, 0.065, 0.045],
        14,
        12,
      ),
    [],
  );
  useFrame((_, dt) => {
    if (useGame.getState().photo || useGame.getState().panel) return;
    spread.current = smoothSpread(
      spread.current,
      sim.flying || sim.action === "stretch",
      dt,
    );
    const p = wingPose(
      sim.elapsed * 19,
      spread.current,
      sim.flying && Math.abs(sim.vy) < 0.4,
    );
    for (const [group, opacity] of [
      [rig.current, Math.min(1, spread.current * 4)],
      [folded.current, Math.max(0, 1 - spread.current * 2.5)],
    ] as const) {
      if (group) {
        group.visible = opacity > 0.01;
        group.traverse((o) => {
          if (o instanceof T.Mesh) {
            const m = o.material as T.MeshStandardMaterial;
            m.transparent = true;
            m.opacity = opacity;
          }
        });
      }
    }
    wingDebug[String(side)] = {
      ...p,
      spread: spread.current,
      phase: sim.elapsed * 19,
    };
    if (shoulder.current) shoulder.current.rotation.z = p.shoulderZ;
    if (elbow.current) elbow.current.rotation.y = p.elbowY;
    if (wrist.current) {
      wrist.current.rotation.z = p.wristZ;
      wrist.current.rotation.x = p.twist * spread.current;
    }
    if (fan.current) fan.current.rotation.y = -p.fan * 0.1;
  });
  return (
    <group position={[side * 0.23, 0.16, -0.01]} scale={[side, 1, 1]}>
      <group ref={folded}>
        <mesh geometry={cover} material={coverMat} castShadow />
        {Array.from({ length: 11 }, (_, n) => (
          <FoldedFeather key={n} n={n} color={n % 2 ? body : color} />
        ))}
      </group>
      <group ref={rig} visible={false}>
        <group ref={shoulder} rotation={[0, 0, -1.24]}>
          <mesh geometry={shoulderGeo} material={featherMat} castShadow />
          {Array.from({ length: 7 }, (_, i) => (
            <FlightFeather
              key={i}
              position={[0.1 + i * 0.045, -0.025, -0.025 - i * 0.015]}
              angle={0.9}
              width={0.09}
              length={0.3 - i * 0.012}
              color={i % 2 ? color : body}
            />
          ))}
          <group ref={elbow} position={[0.4, 0, -0.04]} rotation={[0, 1.65, 0]}>
            <mesh geometry={armGeo} material={featherMat} castShadow />
            {Array.from({ length: 7 }, (_, i) => (
              <FlightFeather
                key={i}
                position={[0.03 + i * 0.05, -0.018, -0.01]}
                angle={0.9}
                width={0.1}
                length={0.32}
                color={i % 2 ? color : body}
              />
            ))}
            <group ref={wrist} position={[0.42, 0, -0.02]}>
              <mesh geometry={wristGeo} material={featherMat} castShadow />
              {Array.from({ length: 6 }, (_, i) => (
                <FlightFeather
                  key={"wrist" + i}
                  position={[-0.04 + i * 0.014, 0.006, -0.015 - i * 0.023]}
                  angle={0.05 + i * 0.14}
                  width={0.1}
                  length={0.22}
                  color={color}
                />
              ))}
              <group ref={fan}>
                {Array.from({ length: 9 }, (_, i) => (
                  <FlightFeather
                    key={i}
                    position={[
                      wristBridge.firstPrimary + i * wristBridge.primaryStep,
                      -0.01,
                      -0.015 - i * 0.021,
                    ]}
                    angle={0.08 + i * 0.105}
                    width={0.105}
                    length={0.45 - i * 0.018}
                    color={i % 2 ? color : body}
                  />
                ))}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
