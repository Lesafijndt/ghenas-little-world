import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { sim, useGame } from "./store";
import { actors, visit } from "./interactions";
import { companionState } from "./behavior";
import { groundHeight } from "./landscape";
import { dimensions } from "./dimensions";
import { Hen } from "./Hen";
import { Gardener } from "./HumanArt";
import { blade, type V3 } from "./art";
import {
  Form,
  Limb,
  Eye,
  Ear,
  FurFringe,
  coatTexture,
  catBody,
  catHead,
  muzzle,
} from "./AnimalArt";
export const animalNames = [
  "Huigi",
  "Ksiusha",
  "Niunea",
  "Silvestru",
  "Visiting cat",
  "Kesha",
];
export function Companion({
  kind,
  index,
  position,
}: {
  kind: "cat" | "dog" | "hen" | "human";
  index: number;
  position: V3;
}) {
  const root = useRef<T.Group>(null),
    tail = useRef<T.Group>(null),
    head = useRef<T.Group>(null),
    legs = useRef<T.Group[]>([]);
  const st = useGame((s) => s.style),
    cat = kind === "cat",
    dog = kind === "dog",
    hen = kind === "hen",
    human = kind === "human";
  const c = cat
    ? [st.cat, "#f1eada", "#88775d", "#27292a", "#7e8584", "#eee9dc"][index]
    : dog
      ? st.dog
      : hen
        ? "#bba88b"
        : st.outfit;
  const scale = cat
    ? dimensions.cat.modelScale * (index === 1 ? 1.06 : 1)
    : dog
      ? dimensions.dog.modelScale
      : hen
        ? dimensions.hen.modelScale
        : 1;
  const actorName = human
    ? "Irina"
    : dog
      ? "Riki"
      : cat
        ? animalNames[index]
        : "Garden hen " + index;
  useEffect(
    () => () => {
      actors.delete(actorName);
    },
    [actorName],
  );
  const coat = useMemo(() => coatTexture(cat ? index : -1, c), [index, c, cat]);
  useFrame(() => {
    if (!root.current || useGame.getState().photo) return;
    if (human && visit.current) {
      const h = visit.current.human;
      root.current.position.set(h.x, h.y, h.z);
      root.current.rotation.y = h.yaw;
      actors.set(actorName, { ...h });
      return;
    }
    const t = sim.elapsed * 0.32 + index * 1.71;
    const state = companionState(
      kind,
      index,
      sim.elapsed,
      sim.time,
      useGame.getState().weather === "Rain",
      sim,
      position,
    );
    const { x, z, nearby, resting } = state;
    root.current.position.lerp(new T.Vector3(x, groundHeight(x, z), z), 0.045);
    root.current.rotation.y = nearby
      ? Math.atan2(sim.x - x, sim.z - z)
      : resting
        ? 1.2
        : Math.atan2(Math.cos(t), -Math.sin(t * 0.8));
    root.current.scale.set(
      scale,
      scale * (resting && !human ? 0.88 : 1),
      scale,
    );
    actors.set(actorName, {
      name: actorName,
      kind,
      x: root.current.position.x,
      y: root.current.position.y,
      z: root.current.position.z,
      yaw: root.current.rotation.y,
    });
    if (tail.current)
      tail.current.rotation.z =
        Math.sin(t * (dog ? 10 : 3)) * (dog ? 0.4 : 0.12);
    if (head.current) {
      head.current.rotation.x = hen
        ? Math.max(0, Math.sin(t * 10)) * 0.7
        : state.mood === "groom"
          ? 0.6
          : nearby
            ? -0.13
            : Math.sin(t * 2) * 0.07;
      head.current.rotation.z =
        state.mood === "groom" ? Math.sin(t * 8) * 0.2 : nearby ? 0.12 : 0;
    }
    legs.current.forEach((l, i) => {
      if (l)
        l.rotation.x = resting
          ? -0.78
          : Math.sin(t * 10 + (i % 2) * Math.PI) * 0.3;
    });
  });
  return (
    <group ref={root} position={position}>
      {human ? (
        <Gardener skin={st.skin} outfit={st.outfit} />
      ) : hen ? (
        <Hen index={index} home={position} />
      ) : (
        <>
          <group
            scale={[
              cat && index === 1 ? 1.25 : dog ? 1.2 : 1,
              1,
              dog ? 1.3 : 1,
            ]}
          >
            <Form
              rings={catBody}
              color="#ffffff"
              map={coat}
              position={[0, 0.57, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            />
          </group>
          <Limb
            points={[
              [0, 0.57, 0.29],
              [0, 0.69, 0.39],
              [0, 0.86, 0.41],
            ]}
            radii={[0.21, 0.19, 0.15]}
            color={c}
          />
          {(dog || (cat && [1, 2, 3, 5].includes(index))) && (
            <Form
              rings={[
                [0, 0.18, 0.33, 0.02, 0.02],
                [0, 0.29, 0.39, 0.15, 0.08],
                [0, 0.52, 0.44, 0.19, 0.07],
                [0, 0.72, 0.42, 0.13, 0.07],
                [0, 0.78, 0.4, 0.02, 0.02],
              ]}
              color={dog ? "#d9b77a" : "#f0ecdf"}
            />
          )}
          {cat && index === 3 && (
            <group position={[0, 0.67, 0.36]}>
              <FurFringe color="#ebe8db" />
            </group>
          )}
          {dog && (
            <group position={[0, 0.55, 0.47]} scale={[1.15, 1.4, 1]}>
              <FurFringe color="#cf9f63" />
            </group>
          )}
          <group
            ref={head}
            position={[0, hen ? 0.94 : dog ? 0.94 : 0.84, hen ? 0.42 : 0.47]}
          >
            <Form
              rings={catHead}
              color={hen ? "#c9b894" : "#ffffff"}
              map={hen ? undefined : coat}
            />
            {hen ? (
              <>
                <Limb
                  points={[
                    [0, 0.12, 0],
                    [0, 0.25, 0.02],
                    [0, 0.27, 0.08],
                  ]}
                  radii={[0.05, 0.07, 0.01]}
                  color="#ae4a3e"
                />
                <Limb
                  points={[
                    [0, -0.02, 0.16],
                    [0, -0.025, 0.3],
                  ]}
                  radii={[0.06, 0.002]}
                  color="#c5a063"
                />
                {[-1, 1].map((side) => (
                  <Eye
                    key={side}
                    position={[side * 0.15, 0.03, 0.13]}
                    color="#5b4a2d"
                  />
                ))}
              </>
            ) : (
              <>
                {cat &&
                  [-1, 1].map((side) => (
                    <Ear key={side} side={side} color={c} />
                  ))}
                {dog &&
                  [-1, 1].map((side) => (
                    <group
                      key={side}
                      position={[side * 0.22, -0.11, -0.03]}
                      rotation={[0, 0, side * 0.12]}
                    >
                      <Form
                        rings={[
                          [0, -0.39, 0, 0.018, 0.03],
                          [0, -0.31, 0, 0.105, 0.12],
                          [0, -0.14, 0, 0.115, 0.12],
                          [0, 0.06, 0, 0.095, 0.07],
                          [0, 0.18, 0, 0.055, 0.04],
                          [0, 0.19, 0, 0.001, 0.001],
                        ]}
                        color="#a86e3d"
                      />
                      <group position={[0, -0.09, 0.045]}>
                        <FurFringe color="#ba8751" kind="ear" />
                      </group>
                    </group>
                  ))}
                <Form
                  rings={muzzle}
                  color={
                    cat && [1, 2, 3, 5].includes(index)
                      ? "#f3eee0"
                      : dog
                        ? "#c8a47a"
                        : "#dbc3a1"
                  }
                  position={[0, 0, dog ? 0.09 : 0]}
                />
                {[-1, 1].map((side) => (
                  <Eye
                    key={side}
                    position={[side * 0.117, 0.027, 0.166]}
                    cat={cat}
                    color={
                      dog ? "#725135" : index === 3 ? "#9db3a2" : "#b2aa6d"
                    }
                  />
                ))}
                <Form
                  rings={[
                    [0, -0.095, 0, 0.003, 0.003],
                    [0, -0.074, 0, 0.031, 0.023],
                    [0, -0.054, 0, 0.042, 0.027],
                    [0, -0.045, 0, 0.005, 0.005],
                  ]}
                  color={dog ? "#34322f" : "#ad867b"}
                  position={[0, 0, dog ? 0.37 : 0.285]}
                />
                <Limb
                  points={[
                    [0, -0.085, dog ? 0.372 : 0.285],
                    [0, -0.125, dog ? 0.367 : 0.282],
                    [-0.035, -0.137, dog ? 0.35 : 0.272],
                  ]}
                  radii={[0.003, 0.003, 0.002]}
                  color="#62524a"
                />
                {cat &&
                  [-1, 1].flatMap((side) =>
                    [0, 1, 2].map((j) => (
                      <Limb
                        key={side + "w" + j}
                        points={[
                          [side * 0.07, -0.09 + j * 0.015, 0.262],
                          [side * 0.22, -0.07 + j * 0.026, 0.29],
                          [side * 0.37, -0.065 + j * 0.036, 0.28],
                        ]}
                        radii={[0.0025, 0.002, 0.0005]}
                        color="#ede3c9"
                      />
                    )),
                  )}
              </>
            )}
          </group>
          {[-1, 1].flatMap((side, n) =>
            (hen ? [0.12] : [-0.34, 0.34]).map((z, j) => (
              <group
                key={`${side}${z}`}
                ref={(e) => {
                  if (e) legs.current[n * 2 + j] = e;
                }}
                position={[side * (dog ? 0.25 : 0.19), 0.46, z]}
              >
                <Limb
                  points={[
                    [0, 0, 0],
                    [0, -0.16, j === 0 ? -0.09 : 0.01],
                    [0, -0.33, j === 0 ? -0.025 : 0.015],
                  ]}
                  radii={hen ? [0.023, 0.018, 0.015] : [0.078, 0.052, 0.035]}
                  color={cat && [1, 2, 3, 5].includes(index) ? "#e9e5d9" : c}
                />
                <Form
                  rings={[
                    [0, -0.44, 0.06, 0.02, 0.03],
                    [0, -0.42, 0.055, 0.078, 0.12],
                    [0, -0.37, 0.045, 0.075, 0.1],
                    [0, -0.32, 0.015, 0.031, 0.035],
                  ]}
                  color={
                    hen
                      ? "#b6965e"
                      : cat && [1, 2, 3, 5].includes(index)
                        ? "#eee8d9"
                        : c
                  }
                />
                {[-1, 0, 1].map((k) => (
                  <Limb
                    key={k}
                    points={[
                      [k * 0.032, -0.39, 0.11],
                      [k * 0.032, -0.42, 0.16],
                    ]}
                    radii={[0.002, 0.001]}
                    color="#897b67"
                  />
                ))}
              </group>
            )),
          )}
          <group ref={tail} position={[0, 0.6, dog ? -0.7 : -0.51]}>
            <Limb
              points={[
                [0, 0, 0],
                [0.02, 0.19, -0.24],
                [0.09, 0.5, -0.39],
                [0.18, 0.63, -0.32],
              ]}
              radii={
                dog
                  ? [0.09, 0.1, 0.065, 0.005]
                  : cat && index === 3
                    ? [0.105, 0.14, 0.105, 0.015]
                    : [0.06, 0.05, 0.035, 0.008]
              }
              color={c}
            />
            {(dog || (cat && index === 3)) && (
              <group position={[0.04, 0.27, -0.26]} rotation={[-0.45, 0, 0]}>
                <FurFringe color={c} kind="tail" />
              </group>
            )}
          </group>
          {hen &&
            [-1, 1].map((side) => (
              <group
                key={side}
                position={[side * 0.26, 0.7, 0]}
                rotation={[0, (side * Math.PI) / 2, 0]}
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <HenFeather key={i} y={-i * 0.035} z={-i * 0.035} />
                ))}
              </group>
            ))}
        </>
      )}
    </group>
  );
}
function HenFeather({ y, z }: { y: number; z: number }) {
  const g = useMemo(() => {
    const g = blade(0.35, 0.12, 0.015, 8);
    g.rotateZ(Math.PI);
    return g;
  }, []);
  return (
    <mesh geometry={g} position={[0, y, z]}>
      <meshStandardMaterial color="#ddc6a0" side={T.DoubleSide} />
    </mesh>
  );
}
