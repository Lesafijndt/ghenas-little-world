import { t, ru, nameRu, weatherRu, safeError } from "./ru";
import { birdClearance, dimensions } from "./dimensions";
import { cottage, groundHeight } from "./landscape";
export type Weather = "Clear" | "Cloudy" | "Rain" | "Wind" | "Mist";
export type BirdStyle = {
  body: string;
  face: string;
  cheek: string;
  wing: string;
  crest: string;
  crestSize: number;
  tailSize: number;
  grass: string;
  flowers: string;
  cat: string;
  dog: string;
  outfit: string;
  skin: string;
};
export const defaults: BirdStyle = {
  body: "#f5edcf",
  face: "#fff5a6",
  cheek: "#ee913b",
  wing: "#fff9e6",
  crest: "#f3df79",
  crestSize: 1,
  tailSize: 1,
  grass: "#8f9e69",
  flowers: "#a99bc7",
  cat: "#d7954a",
  dog: "#bc7d43",
  outfit: "#384b63",
  skin: "#e2b8a2",
};
export const places = [
  {
    id: "home",
    name: t("The little porch"),
    x: cottage.x,
    z: -9,
    text: t("A warm doorstep and a whole day ahead."),
  },
  {
    id: "seeds",
    name: t("Breakfast table"),
    x: -5,
    z: 1,
    text: t("A few sunflower seeds, left just for small visitors."),
  },
  {
    id: "pond",
    name: t("The blue bowl"),
    x: 7,
    z: 5,
    text: t("Clouds fit inside a bowl of water."),
  },
  {
    id: "tree",
    name: t("Walnut lookout"),
    x: -10,
    z: -5,
    text: t("Every leaf has its own patch of sunlight."),
  },
  {
    id: "bench",
    name: t("The quiet bench"),
    x: 9,
    z: -6,
    text: t("A good place to sit without doing anything."),
  },
  {
    id: "coop",
    name: t("Hen corner"),
    x: 14,
    z: 12,
    text: t("The hens have strong opinions about breakfast."),
  },
  {
    id: "corn",
    name: t("The whispering corn"),
    x: -13,
    z: 12,
    text: t("Green sails rustle in the breeze."),
  },
  {
    id: "flowers",
    name: t("Chamomile meadow"),
    x: -6,
    z: 10,
    text: t("Tiny white suns in a sea of green."),
  },
  {
    id: "gate",
    name: t("The old gate"),
    x: 0,
    z: 21,
    text: t("Beyond the gate, fields go on forever."),
  },
  {
    id: "nook",
    name: t("A secret afternoon"),
    x: -18,
    z: -14,
    text: t("A sheltered pocket of garden, just yours."),
  },
  {
    id: "chime",
    name: t("Music in the air"),
    x: 5,
    z: -11,
    text: t("A breeze plays the smallest song."),
  },
  {
    id: "cats",
    name: t("The sunbeam club"),
    x: 13,
    z: 0,
    text: t("Membership requires a very good nap."),
  },
];
export const perches = [
  { x: -10, z: -5, y: 3.77 + birdClearance },
  {
    x: 9,
    z: -6,
    y: dimensions.furniture.benchSeat + groundHeight(9, -6) + birdClearance,
  },
  { x: 0, z: 22, y: 2.25 * dimensions.architecture.gateYScale + birdClearance },
  {
    x: -5,
    z: 1,
    y: dimensions.furniture.tableTop + groundHeight(-5, 1) + birdClearance,
  },
];
export type Sim = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  flying: boolean;
  perched: boolean;
  action: string;
  actionTime: number;
  time: number;
  elapsed: number;
  discovered: string[];
  event: string;
  eventTimer: number;
};
export const initialSim = (): Sim => ({
  x: 0,
  y: birdClearance,
  z: 5,
  vx: 0,
  vy: 0,
  vz: 0,
  yaw: Math.PI,
  flying: false,
  perched: false,
  action: "idle",
  actionTime: 0,
  time: 8.5,
  elapsed: 0,
  discovered: [],
  event: "",
  eventTimer: 35,
});
export const roofs = [
  {
    minX: cottage.x - 4.7,
    maxX: cottage.x + 4.7,
    minZ: -17,
    maxZ: -9,
    height: 6.12 * dimensions.architecture.cottageYScale + birdClearance,
  },
  { minX: 11, maxX: 17, minZ: 10, maxZ: 15, height: 3.2 + birdClearance },
];
const roofAt = (x: number, z: number) =>
  roofs.find((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
export function solidTopAt(x: number, z: number) {
  const roof = roofAt(x, z);
  const side =
    Math.abs(x + 16) < 0.5 && z > -22 && z < 22 && (z < 3.2 || z > 10.8)
      ? groundHeight(x, z) + 1.92 + birdClearance
      : -Infinity;
  const front =
    Math.abs(z - 22) < 0.45
      ? (Math.abs(x) < 2.8 ? 2.25 * dimensions.architecture.gateYScale : 1.37) +
        birdClearance
      : -Infinity;
  return Math.max(roof?.height ?? -Infinity, side, front);
}
export function canOccupy(x: number, z: number, y: number) {
  return Math.abs(x) < 23 && Math.abs(z) < 23 && y >= solidTopAt(x, z);
}
export function step(s: Sim, keys: Set<string>, dt: number, angle: number) {
  dt = Math.min(dt, 0.05);
  s.elapsed += dt;
  s.time = (s.time + dt / 90) % 24;
  s.actionTime = Math.max(0, s.actionTime - dt);
  if (!s.actionTime) s.action = s.flying ? "fly" : "idle";
  const ix = Number(keys.has("d")) - Number(keys.has("a")),
    iz = Number(keys.has("s")) - Number(keys.has("w"));
  const moving = !!(ix || iz);
  const speed = s.flying ? 5.4 : keys.has("shift") ? 4 : 2.3;
  let dx = ix * Math.cos(angle) + iz * Math.sin(angle),
    dz = -ix * Math.sin(angle) + iz * Math.cos(angle);
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;
  const blend = 1 - Math.exp(-dt * 7);
  s.vx += (dx * speed - s.vx) * blend;
  s.vz += (dz * speed - s.vz) * blend;
  if (moving) {
    s.perched = false;
    if (Math.hypot(s.vx, s.vz) > 0.18) s.yaw = Math.atan2(s.vx, s.vz);
    if (!s.flying) s.action = keys.has("shift") ? "run" : "walk";
  }
  if (keys.has(" ")) {
    s.flying = true;
    s.perched = false;
    s.vy += (3.5 - s.vy) * blend;
  } else if (s.flying)
    s.vy +=
      ((keys.has("q") ? -3 : -0.25) - s.vy) * blend;
  else if (!s.perched) s.vy -= 12 * dt;
  const nx = s.x + s.vx * dt,
    nz = s.z + s.vz * dt;
  if (canOccupy(nx, s.z, s.y)) s.x = nx;
  else s.vx = 0;
  if (canOccupy(s.x, nz, s.y)) s.z = nz;
  else s.vz = 0;
  const oldY = s.y;
  s.y = Math.min(13, s.y + s.vy * dt);
  const solidTop = solidTopAt(s.x, s.z);
  if (s.vy < 0 && oldY >= solidTop && s.y < solidTop) {
    s.y = solidTop;
    s.vy = 0;
    s.flying = false;
    s.perched = true;
    s.action = "perch";
  }
  if (s.vy < 0) {
    const p = perches.find(
      (p) =>
        Math.hypot(p.x - s.x, p.z - s.z) < 0.8 && oldY >= p.y && s.y <= p.y,
    );
    if (p) {
      s.y = p.y;
      s.vy = 0;
      s.flying = false;
      s.perched = true;
      s.action = "perch";
    }
  }
  const floor = groundHeight(s.x, s.z) + birdClearance;
  if (s.y <= floor) {
    s.y = floor;
    s.vy = 0;
    s.flying = false;
    s.perched = false;
  }
  for (const p of places)
    if (Math.hypot(s.x - p.x, s.z - p.z) < 2.5 && !s.discovered.includes(p.id))
      s.discovered.push(p.id);
  s.eventTimer -= dt;
  if (s.eventTimer <= 0) {
    s.event = [
      t("The hens found a little breakfast."),
      t("A butterfly is visiting the flowers."),
      t("Huigi is investigating the path."),
      t("A sunbeam has a new sleepy owner."),
    ][Math.floor(s.elapsed / 35) % 4];
    s.eventTimer = 55;
  }
  return s;
}
export function saveData(s: Sim, style: BirdStyle, weather: Weather) {
  return {
    version: 2,
    sim: { x: s.x, y: s.y, z: s.z, time: s.time, discovered: s.discovered },
    style,
    weather,
  };
}
export function validateSave(value: unknown) {
  if (!value || typeof value !== "object")
    throw Error(t("This is not a Little Wings save."));
  const v = value as ReturnType<typeof saveData>;
  if (
    ![1, 2].includes(v.version) ||
    !v.sim ||
    ![v.sim.x, v.sim.y, v.sim.z, v.sim.time].every(Number.isFinite) ||
    Math.abs(v.sim.x) >= 23 ||
    Math.abs(v.sim.z) >= 23 ||
    !canOccupy(v.sim.x, v.sim.z, v.sim.y) ||
    v.sim.y < (v.version === 1 ? 0.45 : birdClearance) ||
    v.sim.y > 13 ||
    v.sim.time < 0 ||
    v.sim.time >= 24 ||
    !Array.isArray(v.sim.discovered)
  )
    throw Error(t("This save is damaged or from another version."));
  const s = initialSim();
  Object.assign(s, {
    x: v.sim.x,
    y: v.sim.y,
    z: v.sim.z,
    time: v.sim.time,
    discovered: [
      ...new Set(
        v.sim.discovered.filter((x) => places.some((p) => p.id === x)),
      ),
    ],
  });
  if (v.version === 1) {
    // v1 used an oversized bird with a 45cm pivot offset. Recognized authored
    // perches are remapped, ground saves are grounded, airborne saves retain
    // clearance. Validation above still rejects corrupt/interior positions.
    const legacyPerches = [4.1, 0.94 + groundHeight(9, -6) + 0.45, 2.69, 1.62];
    const oldPerch = perches.findIndex(
      (p, i) =>
        Math.hypot(p.x - s.x, p.z - s.z) < 0.8 &&
        Math.abs(s.y - legacyPerches[i]) < 0.04,
    );
    const oldRoof = roofAt(s.x, s.z);
    if (oldPerch >= 0) s.y = perches[oldPerch].y;
    else if (
      oldRoof &&
      (Math.abs(s.y - 6.45) < 0.04 || Math.abs(s.y - 3.65) < 0.04)
    )
      s.y = oldRoof.height;
    else if (s.y <= groundHeight(s.x, s.z) + 0.47)
      s.y = groundHeight(s.x, s.z) + birdClearance;
    else
      s.y = Math.max(
        groundHeight(s.x, s.z) + birdClearance,
        s.y - 0.45 + birdClearance,
      );
  }
  s.perched =
    perches.some(
      (p) =>
        Math.hypot(p.x - s.x, p.z - s.z) < 0.8 && Math.abs(p.y - s.y) < 0.04,
    ) || Math.abs(s.y - solidTopAt(s.x, s.z)) < 0.04;
  s.y = Math.max(s.y, groundHeight(s.x, s.z) + birdClearance);
  s.flying = s.y > groundHeight(s.x, s.z) + birdClearance + 0.05 && !s.perched;
  s.action = s.perched ? "perch" : s.flying ? "fly" : "idle";
  const style = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof BirdStyle)[]) {
    const val = v.style?.[key];
    if (
      typeof defaults[key] === "string" &&
      typeof val === "string" &&
      /^#[0-9a-f]{6}$/i.test(val)
    )
      (style as any)[key] = val;
    if (
      typeof defaults[key] === "number" &&
      typeof val === "number" &&
      val >= 0.6 &&
      val <= 1.6
    )
      (style as any)[key] = val;
  }
  return {
    sim: s,
    style,
    weather: ["Clear", "Cloudy", "Rain", "Wind", "Mist"].includes(v.weather)
      ? v.weather
      : ("Clear" as Weather),
  };
}
