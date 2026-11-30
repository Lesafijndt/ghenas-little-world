import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Form, Limb } from "./AnimalArt";
import { Ball } from "./models";
import { sim, useGame } from "./store";
import { companionState } from "./behavior";
import type { V3 } from "./art";
export const henLegSides = [-1, 1] as const;
export const henToes = [-1, 0, 1] as const;
export const henAnatomy = {
  legs: 2,
  forwardToes: 3,
  rearToes: 1,
  headTop: 1.24,
  scale: 0.36,
  tailLength: 0.34,
};
export function henPose(time: number, resting: boolean, pecking: boolean) {
  const phase = time * 7;
  return {
    left: {
      z: resting ? 0 : Math.sin(phase) * 0.065,
      y: resting ? 0 : Math.max(0, Math.sin(phase)) * 0.045,
    },
    right: {
      z: resting ? 0 : -Math.sin(phase) * 0.065,
      y: resting ? 0 : Math.max(0, -Math.sin(phase)) * 0.045,
    },
    peck: pecking ? Math.pow(Math.max(0, Math.sin(time * 3)), 4) * 2.2 : 0,
    bob: resting ? 0 : Math.sin(phase * 2) * 0.009,
  };
}
const body: [number, number, number, number, number][] = [
  [0, 0.28, -0.035, 0.05, 0.06],
  [0, 0.36, -0.035, 0.23, 0.29],
  [0, 0.53, -0.04, 0.32, 0.37],
  [0, 0.72, -0.07, 0.29, 0.32],
  [0, 0.84, -0.07, 0.19, 0.23],
  [0, 0.9, -0.06, 0.04, 0.08],
];
function Feather({
  p,
  r = [0, 0, 0],
  s,
  c,
}: {
  p: V3;
  r?: V3;
  s: V3;
  c: string;
}) {
  return <Ball p={p} rotation={r} s={s} c={c} />;
}
export function Hen({ index, home }: { index: number; home: V3 }) {
  const head = useRef<T.Group>(null),
    trunk = useRef<T.Group>(null),
    tail = useRef<T.Group>(null),
    legs = useRef<T.Group[]>([]);
  const colors = [
    ["#c49a5c", "#e5c48b", "#866139"],
    ["#ece5ce", "#fff4d9", "#b8a98a"],
    ["#655a4e", "#a29277", "#3c3935"],
  ][index % 3];
  useFrame(() => {
    const st = useGame.getState();
    if (st.photo || st.panel || !st.started) return;
    const state = companionState(
      "hen",
      index,
      sim.elapsed,
      sim.time,
      st.weather === "Rain",
      sim,
      home,
    );
    const p = henPose(
      sim.elapsed + index * 1.7,
      state.resting,
      state.mood === "peck",
    );
    if (head.current) {
      head.current.rotation.x = p.peck;
      head.current.position.y = 0.62 - (0.13 * p.peck) / 2.2;
    }
    if (trunk.current) trunk.current.position.y = p.bob;
    if (tail.current) tail.current.rotation.x = -p.peck * 0.07;
    legs.current.forEach((leg, i) => {
      if (leg) {
        const foot = i ? p.right : p.left;
        leg.position.y = foot.y;
        leg.position.z = foot.z;
      }
    });
  });
  return (
    <group name="hen-species-model">
      <group ref={trunk}>
        <Form rings={body} color={colors[0]} surface="feather" />
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.25, 0.61, -0.03]}
            rotation={[0, side * -0.13, side * -0.12]}
          >
            <Feather
              p={[0, 0, 0]}
              s={[0.075, 0.23, 0.28]}
              c={colors[1]}
              r={[0.24, 0, 0]}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <Feather
                key={i}
                p={[side * 0.032, -0.09 - i * 0.012, -0.08 - i * 0.034]}
                s={[0.055, 0.11, 0.13]}
                c={i % 2 ? colors[0] : colors[1]}
                r={[0.5 + i * 0.06, 0, side * -0.12]}
              />
            ))}
          </group>
        ))}
        <group ref={tail} position={[0, 0.71, -0.29]}>
          {[-2, -1, 0, 1, 2].map((i) => (
            <Feather
              key={i}
              p={[i * 0.045, 0.09 + (0.08 - Math.abs(i) * 0.02), -0.13]}
              r={[-0.65, 0, -i * 0.15]}
              s={[0.065, 0.22 - Math.abs(i) * 0.025, 0.065]}
              c={i % 2 ? colors[0] : colors[2]}
            />
          ))}
        </group>
        <group ref={head} position={[0, 0.62, 0.18]}>
          <Limb
            points={[
              [0, 0, 0],
              [0, 0.23, 0.03],
              [0, 0.39, 0.065],
            ]}
            radii={[0.14, 0.105, 0.085]}
            color={colors[1]}
          />
          <Feather p={[0, 0.43, 0.075]} s={[0.125, 0.14, 0.13]} c={colors[1]} />
          <mesh position={[0, 0.405, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.052, 0.13, 4]} />
            <meshStandardMaterial color="#bc8a41" roughness={0.75} />
          </mesh>
          {[-1, 1].map((side) => (
            <group key={side}>
              <Feather
                p={[side * 0.118, 0.456, 0.109]}
                s={[0.019, 0.022, 0.018]}
                c="#171a16"
              />
              <Feather
                p={[side * 0.123, 0.464, 0.118]}
                s={[0.005, 0.005, 0.004]}
                c="#fff3dc"
              />
              <Feather
                p={[side * 0.035, 0.307, 0.151]}
                s={[0.025, 0.058, 0.026]}
                c="#b54034"
              />
            </group>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <Feather
              key={i}
              p={[0, 0.555 + (i === 1 || i === 2 ? 0.024 : 0), 0.16 - i * 0.05]}
              s={[0.025, 0.044 + (i === 1 ? 0.012 : 0), 0.035]}
              c="#b33c31"
            />
          ))}
        </group>
      </group>
      {henLegSides.map((side, i) => (
        <group
          key={side}
          ref={(g) => {
            if (g) legs.current[i] = g;
          }}
        >
          <Limb
            points={[
              [side * 0.125, 0.39, 0.005],
              [side * 0.125, 0.19, -0.035],
              [side * 0.125, 0.035, 0.01],
            ]}
            radii={[0.035, 0.019, 0.015]}
            color="#bc9156"
          />
          {henToes.map((toe) => (
            <Limb
              key={toe}
              points={[
                [side * 0.125, 0.035, 0.01],
                [side * 0.125 + toe * 0.045, 0.022, 0.095],
                [
                  side * 0.125 + toe * 0.065,
                  0.015,
                  0.16 - Math.abs(toe) * 0.025,
                ],
              ]}
              radii={[0.013, 0.011, 0.003]}
              color="#bc9156"
            />
          ))}
          <Limb
            points={[
              [side * 0.125, 0.035, 0.01],
              [side * 0.125, 0.018, -0.075],
            ]}
            radii={[0.012, 0.003]}
            color="#bc9156"
          />
          {[0, 1, 2].map((j) => (
            <Feather
              key={j}
              p={[side * 0.125, 0.075 + j * 0.035, 0.013 - j * 0.009]}
              s={[0.021, 0.008, 0.012]}
              c="#8b6c45"
            />
          ))}
        </group>
      ))}
    </group>
  );
}
