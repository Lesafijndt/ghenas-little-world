import { pettingGeometry } from "./catPetting";
import { motionPose, type Motion } from "./motion";
type Source = HTMLImageElement | HTMLCanvasElement;
type Part = {
  canvas: HTMLCanvasElement;
  px: number;
  py: number;
  kind: "head" | "tail" | "hand" | "foot";
};
type Rig = { base: HTMLCanvasElement; parts: Part[] };
const cache = new Map<string, { source: Source; rig: Rig }>();
// Normalized masks are anatomy-specific; faces stay at original proportions.
const heads: Record<string, number[]> = {
  irina: [0.43, 0.105, 0.13, 0.10, 0.43, 0.20],
  "irina-kiss": [0.43, 0.105, 0.13, 0.10, 0.43, 0.20],
  ghena: [0.775, 0.27, 0.16, 0.24, 0.67, 0.47],
  rest: [0.79, 0.31, 0.17, 0.25, 0.67, 0.51],
  huigi: [0.76, 0.22, 0.23, 0.23, 0.61, 0.35],
  silvestru: [0.65, 0.19, 0.25, 0.23, 0.58, 0.35],
  ksiusha: [0.66, 0.2, 0.27, 0.23, 0.57, 0.37],
  niunea: [0.76, 0.22, 0.23, 0.23, 0.61, 0.35],
  kesha: [0.73, 0.27, 0.25, 0.3, 0.62, 0.45],
  grey: [0.74, 0.3, 0.24, 0.25, 0.65, 0.47],
  suzi: [0.52, 0.2, 0.29, 0.24, 0.5, 0.36],
  felix: [0.52, 0.22, 0.29, 0.25, 0.5, 0.39],
  "riki-rest": [0.52, 0.28, 0.27, 0.29, 0.52, 0.46],
  riki: [0.77, 0.24, 0.24, 0.25, 0.64, 0.43],
  hen1: [0.79, 0.21, 0.19, 0.22, 0.68, 0.37],
  hen2: [0.14, 0.69, 0.18, 0.22, 0.3, 0.58],
  cucosane: [0.79, 0.23, 0.18, 0.24, 0.69, 0.43],
  totosha: [0.78, 0.25, 0.2, 0.25, 0.65, 0.46],
  hedgehog: [0.85, 0.66, 0.18, 0.24, 0.73, 0.66],
};
const tails: Record<string, number[]> = {
  ghena: [0.27, 0.81, 0.3, 0.14, 0.56, 0.7],
  rest: [0.27, 0.81, 0.3, 0.14, 0.56, 0.7],
  huigi: [0.12, 0.35, 0.15, 0.34, 0.18, 0.63],
  niunea: [0.11, 0.35, 0.15, 0.34, 0.18, 0.63],
  silvestru: [0.23, 0.79, 0.25, 0.18, 0.42, 0.71],
  ksiusha: [0.27, 0.87, 0.24, 0.11, 0.47, 0.8],
  kesha: [0.19, 0.83, 0.2, 0.13, 0.4, 0.78],
  grey: [0.2, 0.83, 0.22, 0.12, 0.4, 0.76],
  suzi: [0.27, 0.88, 0.24, 0.1, 0.46, 0.8],
  felix: [0.29, 0.93, 0.25, 0.065, 0.47, 0.87],
  riki: [0.13, 0.63, 0.17, 0.2, 0.27, 0.6],
  "riki-rest": [0.18, 0.88, 0.2, 0.12, 0.34, 0.82],
  hen1: [0.2, 0.48, 0.21, 0.3, 0.34, 0.59],
  hen2: [0.8, 0.25, 0.2, 0.24, 0.7, 0.47],
  cucosane: [0.24, 0.4, 0.27, 0.3, 0.45, 0.58],
  totosha: [0.24, 0.8, 0.25, 0.17, 0.52, 0.64],
};
function layer(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function makeRig(id: string, source: Source): Rig | null {
  const key = cache.get(id);
  if (key?.source === source) return key.rig;
  const walking = id.endsWith("-walk") && id !== "irina-walk";
  if (!heads[id] && !walking && !id.startsWith("irina")) return null;
  const factor = Math.min(1, 512 / source.width),
    w = Math.round(source.width * factor),
    h = Math.round(source.height * factor),
    base = layer(w, h),
    ctx = base.getContext("2d")!;
  ctx.drawImage(source, 0, 0, w, h);
  const baked=layer(w,h);baked.getContext("2d")!.drawImage(base,0,0);
  const parts: Part[] = [];
  const configs: { r: number[]; kind: Part["kind"] }[] = [];
  if (heads[id] || walking)
    configs.push({ r: walking ? heads.huigi : heads[id], kind: "head" });
  if ((tails[id] || walking) && id!=="suzi" && id!=="suzi-walk")
    configs.push({ r: walking ? tails.huigi : tails[id], kind: "tail" });
  if (id === "irina" || id === "irina-kiss")
    configs.push({ r: [0.825, 0.32, 0.12, 0.033, 0.73, 0.335], kind: "hand" });
  if(id === "irina-pet-cat") {
    const handX=pettingGeometry.anchor[0]+pettingGeometry.hand.x/pettingGeometry.height/(source.width/source.height);
    const handY=pettingGeometry.anchor[1]+pettingGeometry.hand.y/pettingGeometry.height;
    configs.push({r:[handX,handY,.075,.055,handX-.1,handY-.1],kind:"hand"});
  }
  if (id === "ghena")
    configs.push(
      { r: [0.64, 0.938, 0.07, 0.035, 0.64, 0.91], kind: "foot" },
      { r: [0.73, 0.925, 0.065, 0.04, 0.73, 0.9], kind: "foot" },
    );
  if (id === "irina-walk") configs.push({r:[.25,.53,.044,.09,.25,.46],kind:"hand"});
  if (id === "irina-walk")
    for (const x of [0.38, 0.48])
      configs.push({ r: [x, 0.956, 0.06, 0.035, x, 0.93], kind: "foot" });
  if (id === "riki") for(const x of [.25,.37,.65,.78]) configs.push({r:[x,.93,.045,.06,x,.86],kind:"foot"});
  if (["huigi","silvestru","ksiusha","niunea","kesha","grey","suzi","felix"].includes(id))
    configs.push({r:[.64,.92,.065,.065,.64,.83],kind:"foot"});
  if (walking)
    for (const x of [0.17, 0.36, 0.65, 0.83])
      configs.push({ r: [x, 0.93, 0.05, 0.055, x, 0.89], kind: "foot" });
  for (const { r, kind } of configs) {
    const [cx, cy, rx, ry, px, py] = r,
      part = layer(w, h),
      p = part.getContext("2d")!;
    p.drawImage(baked, 0, 0, w, h);
    p.globalCompositeOperation = "destination-in";
    p.beginPath();
    p.ellipse(cx * w, cy * h, rx * w, ry * h, 0, 0, Math.PI * 2);
    p.fill();
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.ellipse(
      cx * w,
      cy * h,
      rx * w * 0.86,
      ry * h * 0.86,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
    parts.push({ canvas: part, px: px * w, py: py * h, kind });
  }
  const rig = { base, parts };
  cache.set(id, { source, rig });
  return rig;
}
export function drawRig(
  ctx: CanvasRenderingContext2D,
  id: string,
  source: Source,
  x: number,
  y: number,
  w: number,
  h: number,
  pose: Motion,
) {
  const rig = makeRig(id, source);
  if (!rig) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / rig.base.width, h / rig.base.height);
  ctx.save();
  if (!id.startsWith("irina")) {
    ctx.translate(0, rig.base.height);
    ctx.scale(1, 1 + pose.breath);
    ctx.translate(0, -rig.base.height);
  }
  ctx.drawImage(rig.base, 0, 0);
  ctx.restore();
  let foot = 0;
  for (const part of rig.parts) {
    const angle =
      part.kind === "head"
        ? pose.head
        : part.kind === "tail"
          ? pose.tail
          : part.kind === "hand"
            ? pose.gesture
            : 0;
    ctx.save();
    ctx.translate(part.px, part.py);
    if (part.kind === "foot") {
      const step = pose.feet * (foot++ % 2 ? 1 : -1);
      ctx.translate(step * 5, -Math.max(0, step) * 14);
      ctx.rotate(-Math.max(0,step)*.3);
    }
    ctx.rotate(angle);
    ctx.drawImage(part.canvas, -part.px, -part.py);
    ctx.restore();
  }
  ctx.restore();
  return true;
}
export { motionPose };
