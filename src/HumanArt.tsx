import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { GentleArm } from "./GentleArm";
import { visit, visitPose } from "./interactions";
import { useGame } from "./store";
import * as T from "three";
import { Form, Limb } from "./AnimalArt";
import { combine, tube, type V3 } from "./art";
import { dimensions } from "./dimensions";

// Original geometry studied from local references. No photo pixels or remote calls.
function shawlMap() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const x = c.getContext("2d")!;
  x.fillStyle = "#eee9dc";
  x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = "#27334b";
  x.fillStyle = "#27334b";
  for (const a of [24, 74, 950, 1000]) {
    x.lineWidth = a === 24 || a === 1000 ? 16 : 4;
    x.beginPath();
    x.moveTo(a, 0);
    x.lineTo(a, 1024);
    x.stroke();
  }
  for (let y = 0; y < 1024; y += 35)
    for (const a of [50, 975]) {
      x.lineWidth = 2;
      x.beginPath();
      x.ellipse(a, y, 18, 27, 0, 0, Math.PI * 2);
      x.stroke();
    }
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 5; k++) {
      x.save();
      x.translate(135 + k * 180 + (j % 2) * 50, 60 + j * 145);
      x.rotate(Math.sin(j * 3 + k) * 0.4);
      x.lineWidth = 2.1;
      x.beginPath();
      x.moveTo(0, 60);
      x.bezierCurveTo(-25, 20, 24, -8, 0, -57);
      x.stroke();
      for (let q = 0; q < 8; q++)
        for (const side of [-1, 1]) {
          const y = 48 - q * 13;
          x.beginPath();
          x.moveTo(0, y);
          x.quadraticCurveTo(
            side * 40,
            y - 5,
            side * (21 + (q % 3) * 5),
            y - 22,
          );
          x.quadraticCurveTo(side * 6, y - 22, 0, y);
          x.fill();
        }
      for (let q = 0; q < 8; q++) {
        x.beginPath();
        x.ellipse(Math.cos(q) * 9, -58 + Math.sin(q) * 9, 6, 3, q, 0, 6.29);
        x.fill();
      }
      x.restore();
    }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function AlmondEye({ side }: { side: number }) {
  const g = useMemo(() => {
    const p = [0, 0, 0.002],
      ix: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const u = Math.cos(a);
      p.push(
        u * 0.014,
        Math.sin(a) * 0.006 * (0.8 + 0.2 * Math.abs(u)) + u * side * 0.0015,
        0,
      );
      if (i < 40) ix.push(0, i + 1, i + 2);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [side]);
  return (
    <group
      position={[side * 0.032, 1.551, 0.078]}
      rotation={[0, side * 0.13, 0]}
    >
      <mesh geometry={g}>
        <meshStandardMaterial
          color="#dfdcd1"
          roughness={0.4}
          side={T.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, 0.003]} scale={[0.0058, 0.0058, 0.0016]}>
        <sphereGeometry args={[1, 20, 12]} />
        <meshPhysicalMaterial color="#727e70" roughness={0.18} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, 0.0046]} scale={[0.0027, 0.0033, 0.001]}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color="#252925" roughness={0.25} />
      </mesh>
      <mesh position={[-0.0015, 0.002, 0.0055]}>
        <sphereGeometry args={[0.001, 8, 6]} />
        <meshBasicMaterial color="#f4ede2" />
      </mesh>
      <Limb
        points={[
          [-0.014, -side * 0.0015, 0],
          [0, 0.006, 0.001],
          [0.014, side * 0.0015, 0],
        ]}
        radii={[0.001, 0.0012, 0.0005]}
        color="#654539"
      />
      <Limb
        points={[
          [-0.014, -side * 0.0015, 0],
          [0, -0.005, 0.001],
          [0.014, side * 0.0015, 0],
        ]}
        radii={[0.0005, 0.0007, 0.0005]}
        color="#bf9280"
      />
      <Limb
        points={[
          [-0.018, 0.017, 0],
          [0, 0.022, 0],
          [0.017, 0.018, -0.001],
        ]}
        radii={[0.001, 0.0026, 0.001]}
        color="#50382d"
      />
    </group>
  );
}
function Shawl({ side, map }: { side: number; map: T.Texture }) {
  const g = useMemo(() => {
    const p: number[] = [],
      uv: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= 40; j++)
      for (let i = 0; i <= 40; i++) {
        const v = j / 40,
          u = i / 40,
          y = 0.72 + v * (dimensions.human.neckline - 0.72),
          a = 0.055 + u * 2.9;
        const shoulder = Math.exp(-Math.pow((y - 1.285) / 0.055, 2)),
          neck = Math.max(0, (y - 1.315) / 0.04);
        const width = 0.18 + shoulder * 0.055 - neck * 0.1,
          depth = 0.105 + Math.sin(v * 3.14) * 0.025;
        const fold = Math.sin(u * 22 + v * 2) * 0.004 * Math.sin(v * Math.PI);
        p.push(
          side * (Math.sin(a) * (width + fold) + 0.01),
          y - Math.sin(a) * 0.035,
          Math.cos(a) * (depth + fold),
        );
        uv.push(u, v);
        if (i < 40 && j < 40) {
          const k = j * 41 + i;
          ix.push(k, k + 1, k + 41, k + 1, k + 42, k + 41);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }, [side]);
  return (
    <mesh geometry={g} castShadow receiveShadow>
      <meshStandardMaterial
        map={map}
        color="#fffdf5"
        roughness={0.95}
        side={T.DoubleSide}
      />
    </mesh>
  );
}
export function Gardener({ skin, outfit }: { skin: string; outfit: string }) {
  const map = useMemo(shawlMap, []);
  const headPose = useRef<T.Group>(null);
  useFrame(() => {
    if (
      headPose.current &&
      !useGame.getState().photo &&
      !useGame.getState().panel
    ) {
      headPose.current.rotation.x = visit.current
        ? visitPose(visit.current.kind, visit.current.elapsed).headTilt
        : 0;
      headPose.current.position.z = visit.current
        ? visitPose(visit.current.kind, visit.current.elapsed).headForward
        : 0;
    }
  });
  const face = useMemo(() => {
    const g = new T.SphereGeometry(1, 64, 56),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i),
        front = Math.max(0, p.getZ(i)),
        jaw = yy < -0.3 ? 1 - (Math.abs(yy) - 0.3) * 0.25 : 1;
      const x = p.getX(i) * 0.077 * jaw,
        y = 1.54 + yy * 0.122;
      // Soft cheek planes, narrow bridge and rounded tip are part of the face mesh.
      const nose =
        Math.exp(-Math.pow(x / 0.013, 2)) *
        (0.021 * Math.exp(-Math.pow((y - 1.523) / 0.018, 2)) +
          0.008 * Math.exp(-Math.pow((y - 1.552) / 0.032, 2)));
      const cheek =
        0.004 *
        Math.exp(
          -Math.pow((Math.abs(x) - 0.043) / 0.02, 2) -
            Math.pow((y - 1.514) / 0.027, 2),
        );
      p.setXYZ(
        i,
        x,
        y,
        p.getZ(i) * 0.079 + (nose + cheek) * Math.pow(front, 4),
      );
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const hair = useMemo(
    () =>
      combine(
        Array.from({ length: 76 }, (_, i) => {
          const a = 0.83 + (i / 75) * (Math.PI * 2 - 1.66),
            side = Math.sin(a),
            back = Math.cos(a),
            front = back > 0;
          const start: V3 = [
            side * 0.059,
            1.633 + Math.abs(back) * 0.025,
            back * 0.04 - 0.014,
          ];
          const endY = front
            ? side < 0
              ? 1.29
              : 1.35
            : 1.18 + (i % 5) * 0.014;
          return tube(
            [
              start,
              [side * 0.081 - (front ? 0.012 : 0), 1.568, back * 0.072 - 0.008],
              [side * 0.087 - (front ? 0.014 : 0), 1.43, back * 0.08 - 0.023],
              [side * 0.107, endY, back * 0.07 - 0.035],
            ],
            [0.009, 0.01, 0.009, 0.001],
            28,
            7,
          );
        }),
      ),
    [],
  );
  const fringe = useMemo(
    () =>
      combine(
        Array.from({ length: 24 }, (_, i) => {
          const f = i / 23;
          return tube(
            [
              [0.037 + f * 0.011, 1.65 - f * 0.015, 0.007],
              [-0.012 + f * 0.014, 1.624 - f * 0.021, 0.063],
              [-0.06 - f * 0.006, 1.56 - f * 0.035, 0.056],
              [-0.073 - f * 0.004, 1.44 - f * 0.08, 0.02],
            ],
            [0.005, 0.007, 0.006, 0.0005],
            26,
            6,
          );
        }),
      ),
    [],
  );
  return (
    <group scale={dimensions.human.height / 1.67}>
      <Form
        rings={[
          [0, 0.69, 0, 0.14, 0.105],
          [0, 0.83, 0, 0.163, 0.11],
          [0, 0.98, 0, 0.125, 0.1],
          [0, 1.12, 0.004, 0.155, 0.12],
          [0, 1.3, 0, 0.185, 0.105],
          [0, 1.33, 0, 0.145, 0.08],
          [0, dimensions.human.neckline, 0, 0.065, 0.065],
        ]}
        color={outfit}
        surface="linen"
      />
      <Limb
        points={[
          [0, 1.32, 0],
          [0, 1.44, 0],
        ]}
        radii={[0.052, 0.045]}
        color={skin}
      />
      <group ref={headPose} position={[0, 1.42, 0]}>
        <group position={[0, -1.42, 0]}>
          <mesh geometry={face} castShadow receiveShadow>
            <meshStandardMaterial color={skin} roughness={0.68} />
          </mesh>
          <AlmondEye side={-1} />
          <AlmondEye side={1} />
          {[-1, 1].map((side) => (
            <group key={"face" + side}>
              <mesh
                position={[side * 0.075, 1.522, -0.004]}
                scale={[0.012, 0.025, 0.012]}
              >
                <sphereGeometry args={[1, 20, 16]} />
                <meshStandardMaterial color={skin} roughness={0.7} />
              </mesh>
              <mesh
                position={[side * 0.009, 1.514, 0.095]}
                scale={[0.003, 0.0018, 0.0015]}
              >
                <sphereGeometry args={[1, 12, 8]} />
                <meshStandardMaterial color="#825e52" />
              </mesh>
            </group>
          ))}
          <Limb
            points={[
              [-0.023, 1.487, 0.07],
              [-0.01, 1.49, 0.078],
              [0, 1.488, 0.081],
              [0.01, 1.49, 0.078],
              [0.023, 1.487, 0.07],
            ]}
            radii={[0.0006, 0.003, 0.002, 0.003, 0.0006]}
            color="#a55660"
          />
          <Limb
            points={[
              [-0.022, 1.485, 0.071],
              [0, 1.482, 0.08],
              [0.022, 1.485, 0.071],
            ]}
            radii={[0.0005, 0.004, 0.0005]}
            color="#b96e74"
          />
          <Limb
            points={[
              [-0.02, 1.486, 0.074],
              [0, 1.486, 0.083],
              [0.02, 1.486, 0.074],
            ]}
            radii={[0.0003, 0.0005, 0.0003]}
            color="#734b46"
          />
          {/* Close the exposed crown between strand roots; the side-part locks sit above it. */}
          <mesh
            position={[0, 1.54, 0]}
            scale={[0.079, 0.127, 0.082]}
            castShadow
          >
            <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, 0.82]} />
            <meshStandardMaterial color="#473027" roughness={0.56} />
          </mesh>
          <mesh geometry={hair} castShadow>
            <meshStandardMaterial color="#473027" roughness={0.56} />
          </mesh>
          <mesh geometry={fringe} castShadow>
            <meshStandardMaterial color="#56392b" roughness={0.56} />
          </mesh>
        </group>
      </group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <GentleArm side={side} skin={skin} />
          <Limb
            points={[
              [side * 0.09, 0.76, 0],
              [side * 0.095, 0.4, 0],
              [side * 0.095, 0.075, 0],
            ]}
            radii={[0.073, 0.053, 0.038]}
            color="#303746"
          />
          <Form
            rings={[
              [0, 0, 0.04, 0.05, 0.105],
              [0, 0.025, 0.04, 0.055, 0.11],
              [0, 0.065, 0.015, 0.042, 0.068],
              [0, 0.09, 0, 0.025, 0.035],
            ]}
            color="#544238"
            position={[side * 0.095, 0, 0]}
          />
          {/* Draped botanical panels: geometry and woven drawing, not a photographic decal. */}
          <Shawl side={side} map={map} />
        </group>
      ))}
    </group>
  );
}
