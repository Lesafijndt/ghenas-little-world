import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { tube, material } from "./art";
import { visit, visitPose } from "./interactions";
import { useGame } from "./store";
export function GentleArm({ side, skin }: { side: number; skin: string }) {
  const upper = useRef<T.Mesh>(null),
    lower = useRef<T.Mesh>(null),
    hand = useRef<T.Group>(null);
  const shoulder = new T.Vector3(side * 0.17, 1.3, 0),
    elbow = new T.Vector3(),
    target = new T.Vector3();
  const link = (mesh: T.Mesh | null, a: T.Vector3, b: T.Vector3) => {
    if (!mesh) return;
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    const d = b.clone().sub(a);
    mesh.scale.y = d.length();
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  };
  useFrame(() => {
    if (useGame.getState().photo) return;
    const v = visit.current,
      p = v ? visitPose(v.kind, v.elapsed) : null;
    const anchor = p
      ? side < 0
        ? p.palm
        : p.right
      : [side * 0.195, 0.845, 0.12];
    const amount = p ? p.offer : 0;
    target.set(
      side * 0.195 + (anchor[0] - side * 0.195) * amount,
      0.845 + (anchor[1] - 0.845) * amount,
      0.12 + (anchor[2] - 0.12) * amount,
    );
    elbow.copy(shoulder).add(target).multiplyScalar(0.5);
    elbow.x += side * 0.09;
    elbow.z -= 0.065;
    link(upper.current, shoulder, elbow);
    link(lower.current, elbow, target);
    if (hand.current) {
      hand.current.position.copy(target);
      hand.current.rotation.x = p ? -0.05 : Math.PI / 2;
    }
  });
  return (
    <>
      <mesh ref={upper} material={material("linen", "#e9e6db")} castShadow>
        <cylinderGeometry args={[0.044, 0.055, 1, 14]} />
      </mesh>
      <mesh ref={lower} material={material("linen", "#e9e6db")} castShadow>
        <cylinderGeometry args={[0.028, 0.042, 1, 14]} />
      </mesh>
      <group ref={hand}>
        <mesh
          scale={[0.039, 0.013, 0.052]}
          material={material("feather", skin)}
          castShadow
        >
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            geometry={tube(
              [
                [(i - 1.5) * 0.017, 0, 0.025],
                [(i - 1.5) * 0.017, -0.002, 0.075],
                [(i - 1.5) * 0.016, -0.009, 0.09],
              ],
              [0.007, 0.005, 0.002],
              10,
              7,
            )}
            material={material("feather", skin)}
            castShadow
          />
        ))}
        <mesh
          geometry={tube(
            [
              [side * 0.028, 0, -0.01],
              [side * 0.06, 0, 0.015],
              [side * 0.064, -0.005, 0.04],
            ],
            [0.009, 0.007, 0.003],
            10,
            7,
          )}
          material={material("feather", skin)}
        />
      </group>
    </>
  );
}
