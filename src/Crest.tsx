import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { sim, useGame } from "./store";
export const crestLengths = [0.29, 0.38, 0.46, 0.43, 0.36, 0.4, 0.32];
/** Two cambered vanes share a central rachis; their width tapers to a real tip. */
export function crestFeather(length: number, index: number) {
  const positions: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= 20; j++) {
    const t = j / 20,
      width =
        0.028 *
        [0.78, 1, 0.88, 0.76, 0.94, 0.82, 0.72][index] *
        Math.pow(Math.sin(Math.PI * t), 0.8) *
        (1 - 0.55 * t);
    const x = (index - 3) * 0.009 + (index - 3) * 0.012 * t * t;
    const arc = 1.15 + (index % 3) * 0.12;
    const y = (length * Math.sin(t * arc)) / Math.sin(arc),
      z = -0.025 * t - (0.29 + (index % 3) * 0.025) * Math.pow(t, 2.3);
    for (const side of [-1, 0, 1])
      positions.push(
        x + side * width,
        y,
        z + (side === 0 ? 0.004 * Math.sin(Math.PI * t) : 0),
      );
    if (j < 20)
      for (let k = 0; k < 2; k++) {
        const a = j * 3 + k;
        indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
export function Crest({ color, size }: { color: string; size: number }) {
  const root = useRef<T.Group>(null),
    plumes = useRef<T.Mesh[]>([]);
  const geometry = useMemo(() => crestLengths.map(crestFeather), []);
  useEffect(() => () => geometry.forEach((g) => g.dispose()), [geometry]);
  useFrame((_, dt) => {
    const state = useGame.getState();
    if (!root.current || state.photo || state.panel || !state.started) return;
    const raised =
      sim.action === "curious" ||
      sim.action === "scream" ||
      sim.action === "happy";
    const target = sim.flying
      ? -0.32
      : sim.action === "sleep"
        ? -0.4
        : raised
          ? 0.28
          : -0.25;
    root.current.rotation.x = T.MathUtils.damp(
      root.current.rotation.x,
      target,
      5,
      dt,
    );
    plumes.current.forEach((m, i) => {
      if (m)
        m.rotation.x = state.reduced
          ? 0
          : Math.sin(sim.elapsed * (sim.flying ? 5 : 1.8) + i * 0.55) *
            (sim.flying ? 0.025 : 0.008) *
            (crestLengths[i] / 0.46);
    });
  });
  return (
    <group
      ref={root}
      position={[0, 0.24, -0.025]}
      rotation={[-0.25, 0, 0]}
      scale={[1, size, 1]}
    >
      {geometry.map((g, i) => (
        <mesh
          key={i}
          ref={(m) => {
            if (m) plumes.current[i] = m;
          }}
          geometry={g}
          rotation={[0, 0.3 + (i % 3) * 0.16, (i - 3) * -0.018]}
          castShadow
        >
          <meshStandardMaterial
            color={color}
            side={T.DoubleSide}
            roughness={0.88}
          />
        </mesh>
      ))}
    </group>
  );
}
