import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { dimensions } from "./dimensions";
import { Ball } from "./models";
import { blade, loft, material, tube } from "./art";
import { sim, useGame } from "./store";
import { CockatielBeak } from "./CockatielBeak";
import { FlightWing } from "./FlightWing";
import { advanceBodyPose } from "./flight";
import { Crest } from "./Crest";
function Feather({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width = 0.1,
  length = 0.4,
  color = "#fff",
}: any) {
  const geometry = useMemo(() => {
    const g = blade(length, width, 0.025, 10);
    g.rotateZ(Math.PI);
    return g;
  }, [width, length]);
  const mat = useMemo(() => {
    const m = material("feather", color).clone();
    m.side = T.DoubleSide;
    return m;
  }, [color]);
  return (
    <mesh
      geometry={geometry}
      position={position}
      rotation={rotation}
      material={mat}
      castShadow
    />
  );
}
function Sculpt({
  rings,
  c,
  p = [0, 0, 0],
}: {
  rings: [number, number, number, number, number][];
  c: string;
  p?: [number, number, number];
}) {
  const geometry = useMemo(() => loft(rings, 32), [rings]);
  return (
    <mesh
      position={p}
      geometry={geometry}
      material={material("feather", c)}
      castShadow
      receiveShadow
    />
  );
}
const torso: [number, number, number, number, number][] = [
  [0, -0.48, -0.06, 0.04, 0.05],
  [0, -0.38, -0.04, 0.17, 0.18],
  [0, -0.18, 0, 0.26, 0.25],
  [0, 0.02, 0.03, 0.29, 0.285],
  [0, 0.2, 0.05, 0.255, 0.24],
  [0, 0.34, 0.065, 0.15, 0.155],
  [0, 0.46, 0.07, 0.11, 0.11],
  [0, 0.5, 0.07, 0.01, 0.01],
];
const skull: [number, number, number, number, number][] = [
  [0, -0.21, 0, 0.07, 0.09],
  [0, -0.13, 0.02, 0.17, 0.17],
  [0, -0.02, 0.02, 0.22, 0.22],
  [0, 0.1, 0, 0.225, 0.215],
  [0, 0.21, -0.025, 0.17, 0.16],
  [0, 0.275, -0.045, 0.045, 0.055],
  [0, 0.28, -0.045, 0.002, 0.002],
];
function Cheek({ side, color }: { side: number; color: string }) {
  const g = useMemo(() => {
    const p: number[] = [],
      ix: number[] = [];
    const centers = new T.CatmullRomCurve3(
      skull.map((r) => new T.Vector3(r[0], r[1], r[2])),
      false,
      "centripetal",
    );
    const radii = new T.CatmullRomCurve3(
      skull.map((r) => new T.Vector3(r[3], r[4], 0)),
      false,
      "centripetal",
    );
    const sample = (y: number, z: number) => {
      let lo = 0,
        hi = 1;
      for (let k = 0; k < 16; k++) {
        const t = (lo + hi) / 2;
        if (centers.getPoint(t).y < y) lo = t;
        else hi = t;
      }
      const t = (lo + hi) / 2,
        c = centers.getPoint(t),
        r = radii.getPoint(t);
      return (
        side *
        (r.x * Math.sqrt(Math.max(0, 1 - ((z - c.z) / r.y) ** 2)) + 0.002)
      );
    };
    for (let j = 0; j <= 10; j++)
      for (let i = 0; i <= 52; i++) {
        const a = (i / 52) * Math.PI * 2,
          r = (j / 10) * (1 + Math.sin(i * 2.7) * 0.04);
        const y = -0.065 + Math.sin(a) * 0.064 * r,
          z = -0.005 + Math.cos(a) * 0.074 * r;
        p.push(sample(y, z), y, z);
        if (j < 10 && i < 52) {
          const k = j * 53 + i;
          ix.push(k, k + 1, k + 53, k + 1, k + 54, k + 53);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [side]);
  return (
    <mesh geometry={g}>
      <meshStandardMaterial
        color={color}
        side={T.DoubleSide}
        roughness={0.94}
      />
    </mesh>
  );
}
export function Bird() {
  const root = useRef<T.Group>(null),
    head = useRef<T.Group>(null),
    left = useRef<T.Group>(null),
    right = useRef<T.Group>(null),
    tail = useRef<T.Group>(null),
    eyes = useRef<T.Group[]>([]),
    legs = useRef<T.Group[]>([]);
  const st = useGame((s) => s.style);
  const pose = useRef({ yaw: sim.yaw, pitch: 0, bank: 0 });
  const initialized = useRef(false);
  useFrame((_, dt) => {
    if (!root.current) return;
    const state = useGame.getState();
    if (!initialized.current) {
      root.current.position.set(sim.x, sim.y, sim.z);
      root.current.rotation.set(0, sim.yaw, 0, "YXZ");
      initialized.current = true;
    }
    if (state.photo || state.panel || !state.started) return;
    const t = sim.elapsed,
      walking = sim.action === "walk" || sim.action === "run",
      reduced = state.reduced;
    root.current.position.set(sim.x, sim.y, sim.z);
    pose.current = advanceBodyPose(
      pose.current,
      sim.vx,
      sim.vz,
      sim.yaw,
      sim.flying,
      dt,
    );
    const attitude = pose.current;
    root.current.rotation.set(
      attitude.pitch,
      attitude.yaw,
      attitude.bank,
      "YXZ",
    );
    root.current.scale.set(
      dimensions.bird.modelScale,
      dimensions.bird.modelScale *
        (reduced || sim.flying ? 1 : 1 + Math.sin(t * 3) * 0.009),
      dimensions.bird.modelScale,
    );
    if (head.current) {
      head.current.rotation.x = T.MathUtils.damp(
        head.current.rotation.x,
        sim.flying
          ? -attitude.pitch * 0.75
          : sim.action === "scritches"
            ? 0.45 + Math.sin(t * 6) * 0.04
            : sim.action === "eat" || sim.action === "drink"
              ? Math.sin(t * 8) * 0.22 + 0.65
              : sim.action === "preen"
                ? 0.85
                : sim.action === "sleep"
                  ? 0.4
                  : Math.sin(t * 0.8) * 0.05,
        9,
        dt,
      );
      head.current.rotation.y = T.MathUtils.damp(
        head.current.rotation.y,
        sim.flying
          ? 0
          : sim.action === "preen"
            ? 1
            : sim.action === "curious"
              ? Math.sin(t * 2) * 0.5
              : Math.sin(t * 0.6) * 0.09,
        8,
        dt,
      );
      head.current.rotation.z = T.MathUtils.damp(
        head.current.rotation.z,
        sim.flying
          ? 0
          : sim.action === "sleep"
            ? 0.3
            : sim.action === "curious"
              ? 0.25
              : Math.sin(t * 1.3) * 0.05,
        7,
        dt,
      );
    }
    if (tail.current)
      tail.current.rotation.x =
        1.35 + (sim.flying ? 0.15 : 0) + Math.sin(t * 2) * 0.025;
    eyes.current.forEach((e) => {
      if (e) e.scale.y = sim.action === "sleep" || t % 4.7 < 0.12 ? 0.12 : 1;
    });
    legs.current.forEach((l, i) => {
      if (l) {
        l.position.y = T.MathUtils.damp(
          l.position.y,
          sim.flying ? -0.31 : -0.39,
          9,
          dt,
        );
        l.rotation.x = sim.flying
          ? 1.15
          : walking
            ? Math.sin(t * (sim.action === "run" ? 18 : 11) + i * Math.PI) *
              0.55
            : sim.action === "scratch" && i === 0
              ? -1.3 + Math.sin(t * 15) * 0.15
              : 0;
      }
    });
  });
  return (
    <group ref={root} scale={dimensions.bird.modelScale}>
      <group position={[0, 0.09, 0]}>
        <Sculpt rings={torso} c={st.body} />
        <FlightWing side={-1} color={st.wing} body={st.body} />
        <FlightWing side={1} color={st.wing} body={st.body} />
        <group
          ref={tail}
          position={[0, -0.22, -0.24]}
          rotation={[1.35, 0, 0]}
          scale={[1, st.tailSize, 1]}
        >
          {[-2, -1, 0, 1, 2].map((i) => (
            <Feather
              key={i}
              position={[i * 0.055, 0, -Math.abs(i) * 0.009]}
              rotation={[0, 0, i * -0.055]}
              width={0.09}
              length={1.38 - Math.abs(i) * 0.14}
              color={i === 0 ? st.crest : Math.abs(i) === 1 ? st.body : st.wing}
            />
          ))}
        </group>
        <group ref={head} position={[0, 0.47, 0.075]} scale={0.8}>
          <Sculpt rings={skull} c={st.face} />
          {[-1, 1].map((side, i) => (
            <group key={side}>
              <Cheek side={side} color={st.cheek} />
              <group
                ref={(e) => {
                  if (e) eyes.current[i] = e;
                }}
                position={[side * 0.212, 0.065, 0.065]}
                rotation={[0, side * 1.02, 0]}
              >
                <Ball s={[0.03, 0.035, 0.012]} c="#c6b6a4" />
                <Ball p={[0, 0, 0.01]} s={[0.024, 0.029, 0.012]} c="#282b29" />
                <Ball
                  p={[-0.006, 0.009, 0.021]}
                  s={[0.004, 0.005, 0.003]}
                  c="#fff9e5"
                />
              </group>
            </group>
          ))}
          <CockatielBeak />
          <Crest color={st.crest} size={st.crestSize} />
        </group>
        {[-1, 1].map((side, i) => (
          <group
            key={side}
            ref={(e) => {
              if (e) legs.current[i] = e;
            }}
            position={[side * 0.13, -0.39, 0.08]}
          >
            <mesh
              geometry={tube(
                [
                  [0, 0.08, -0.01],
                  [0, -0.025, 0],
                  [0, -0.14, 0.02],
                ],
                [0.04, 0.022, 0.017],
                12,
                8,
              )}
              material={material("feather", "#cfa59d")}
              castShadow
            />
            {[-1, 1].flatMap((direction) =>
              [-1, 1].map((n) => (
                <group key={direction + ":" + n}>
                  <mesh
                    geometry={tube(
                      [
                        [0, -0.13, 0.02],
                        [n * 0.035, -0.145, 0.02 + direction * 0.055],
                        [
                          n * 0.052,
                          -0.145,
                          0.02 + direction * (n === 1 ? 0.12 : 0.095),
                        ],
                      ],
                      [0.012, 0.009, 0.005],
                      12,
                      7,
                    )}
                    material={material("feather", "#d8aaa2")}
                    castShadow
                  />
                  <mesh
                    geometry={tube(
                      [
                        [
                          n * 0.052,
                          -0.145,
                          0.02 + direction * (n === 1 ? 0.12 : 0.095),
                        ],
                        [
                          n * 0.054,
                          -0.15,
                          0.02 + direction * (n === 1 ? 0.14 : 0.115),
                        ],
                        [
                          n * 0.055,
                          -0.17,
                          0.02 + direction * (n === 1 ? 0.145 : 0.12),
                        ],
                      ],
                      [0.006, 0.004, 0.0005],
                      8,
                      6,
                    )}
                    material={material("feather", "#a29485")}
                    castShadow
                  />
                </group>
              )),
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
