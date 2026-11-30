import { nameRu } from "./ru";
import { placeNameLabel, type NameRect } from "./labels";
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { cast } from "./cast";
import { actors } from "./interactions";
import { sim, useGame } from "./store";
const characters = [
  ...cast.map((c) => ({ name: c.name, kind: c.kind })),
  { name: "Ghena", kind: "bird" },
];
const projected = new Map<string, { x: number; y: number; visible: boolean }>();
// One canvas projection producer; labels themselves belong to the ordinary UI root.
export function NameLabels() {
  useFrame(({ camera, size }) => {
    for (const c of characters) {
      const actor =
        c.name === "Ghena"
          ? { x: sim.x, y: sim.y, z: sim.z }
          : actors.get(c.name);
      if (!actor) {
        projected.set(c.name, { x: 0, y: 0, visible: false });
        continue;
      }
      const d = Math.hypot(actor.x - sim.x, actor.z - sim.z),
        p = new T.Vector3(
          actor.x,
          actor.y +
            (c.kind === "human" ? 1.82 : c.kind === "bird" ? 0.3 : 0.65),
          actor.z,
        ).project(camera);
      projected.set(c.name, {
        x: T.MathUtils.clamp(((p.x + 1) * size.width) / 2, 48, size.width - 48),
        y: T.MathUtils.clamp(
          ((1 - p.y) * size.height) / 2,
          112,
          size.height - 130,
        ),
        visible: d < (c.kind === "human" ? 12 : 8) && p.z < 1 && p.z > -1,
      });
    }
  });
  return null;
}
export function ActorNames() {
  const refs = useRef(new Map<string, HTMLSpanElement>());
  const started = useGame((s) => s.started),
    photo = useGame((s) => s.photo);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const occupied: NameRect[] = [];
      for (const c of characters) {
        const p = projected.get(c.name),
          el = refs.current.get(c.name);
        if (!el) continue;
        el.style.visibility =
          started && !photo && p?.visible ? "visible" : "hidden";
        if (p) {
          const r = placeNameLabel(
            { x: p.x, y: p.y, width: el.offsetWidth, height: el.offsetHeight },
            occupied,
            112,
            window.innerHeight - 130,
          );
          if (p.visible) occupied.push(r);
          el.style.transform = `translate(${r.x}px,${r.y}px) translate(-50%,-100%)`;
        }
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [started, photo]);
  return (
    <div className="actor-names" aria-hidden={photo || !started}>
      {characters.map((c) => (
        <span
          key={c.name}
          className="name-tag"
          ref={(el) => {
            if (el) refs.current.set(c.name, el);
          }}
        >
          {nameRu(c.name)}
        </span>
      ))}
    </div>
  );
}
