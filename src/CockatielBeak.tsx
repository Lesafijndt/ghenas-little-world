import { useMemo } from "react";
import { makeCockatielBeak } from "./beakGeometry";
export function CockatielBeak() {
  const g = useMemo(makeCockatielBeak, []);
  return (
    <group>
      <mesh geometry={g.lower} castShadow>
        <meshStandardMaterial color="#c1a69c" roughness={0.65} />
      </mesh>
      <mesh geometry={g.upper} castShadow>
        <meshStandardMaterial color="#cfb2a7" roughness={0.6} />
      </mesh>
      <mesh geometry={g.seam}>
        <meshStandardMaterial color="#927f74" roughness={0.9} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.025, 0.014, 0.25]}
          scale={[0.005, 0.0035, 0.002]}
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#88766d" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
