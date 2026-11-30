import { yardDoorProp } from "./yardDoor";
import { routine, walkingEnabled } from "./routines";
import { encounterActions } from "./encounters";
export const WORLD = { width: 3600, height: 1800 };
export const SAVE_KEY = "little-wings-storybook-v1";
export type StoryState = {
  version: 1;
  x: number;
  y: number;
  height: number;
  vx: number;
  vy: number;
  lift: number;
  facing: number;
  elapsed: number;
  time: number;
  found: string[];
  met: string[];
  action: string;
  actionUntil: number;
  completed: boolean;
  memories: string[];
  npcDelays: Record<string, number>;
  yardDoorOpen: boolean;
};
export type Point = {
  id: string;
  name: string;
  x: number;
  y: number;
  text: string;
  kind?: string;
};
export const places: Point[] = [
  {
    id: "porch",
    name: "Первая тропинка",
    x: 240,
    y: 1510,
    text: "Солнечная дорожка приглашает заглянуть чуть дальше.",
  },
  {
    id: "geranium",
    name: "Герань у окна",
    x: 2930,
    y: 1070,
    text: "Красные лепестки похожи на маленькие сердечки.",
  },
  {
    id: "gate",
    name: "Старая калитка",
    x: 2330,
    y: 700,
    text: "За узорчатой калиткой начинается большой мир.",
  },
  {
    id: "cats",
    name: "Кошачья компания",
    x: 1240,
    y: 1100,
    text: "Знакомые мордочки. Huigi возится с тестом, а рядом ждут семена и маленькие грядки.",
  },
  {
    id: "daisies",
    name: "Море ромашек",
    x: 1530,
    y: 1430,
    text: "Здесь можно спрятаться среди белых лепестков.",
  },
  {
    id: "corn",
    name: "Кукурузный край",
    x: 400,
    y: 820,
    text: "Листья шепчут друг другу на ветру.",
  },
  {
    id: "pond",
    name: "Облака в воде",
    x: 2230,
    y: 1230,
    text: "В маленькой воде помещается целое небо.",
  },
  {
    id: "riki",
    name: "Рыжий друг",
    x: 2560,
    y: 1240,
    text: "Рики машет пушистым хвостом. Иногда его ждёт неглубокая купальня.",
  },
  {
    id: "hens",
    name: "Куриные разговоры",
    x: 600,
    y: 850,
    text: "Курочки знают всё о хорошем завтраке.",
  },
  {
    id: "shade",
    name: "Тихая тень",
    x: 800,
    y: 1060,
    text: "Под листьями прохладно даже в полдень.",
  },
  {
    id: "perch",
    name: "Высокая веточка",
    x: 1680,
    y: 780,
    text: "Отсюда видно, как медленно плывут облака.",
  },
  {
    id: "irina",
    name: "В конце тропинки",
    x: 3160,
    y: 1080,
    text: "Ирина здесь. Можно просто побыть рядом.",
  },
];
export const cast: Point[] = [
  {
    id: "huigi",
    name: "Huigi",
    x: 1120,
    y: 1110,
    text: "Huigi потягивается и отвечает тихим мурчанием.",
    kind: "cat",
  },
  {
    id: "silvestru",
    name: "Silvestru",
    x: 1270,
    y: 1050,
    text: "Silvestru важно поправляет белую манишку.",
    kind: "cat",
  },
  {
    id: "ksiusha",
    name: "Ksiusha",
    x: 1400,
    y: 1170,
    text: "Ksiusha прикрывает глаза от удовольствия.",
    kind: "cat",
  },
  {
    id: "niunea",
    name: "Niunea",
    x: 1330,
    y: 1300,
    text: "Niunea с любопытством следит за хохолком.",
    kind: "cat",
  },
  {
    id: "kesha",
    name: "Kesha",
    x: 1510,
    y: 1120,
    text: "Kesha весело взмахивает хвостом.",
    kind: "cat",
  },
  {
    id: "suzi",
    name: "Suzi",
    x: 1600,
    y: 1150,
    text: "Suzi поднимает зелёные глаза и тихонько мурлычет.",
    kind: "cat",
  },
  {
    id: "felix",
    name: "Felix",
    x: 1480,
    y: 1310,
    text: "Felix важно подставляет белую манишку солнцу.",
    kind: "cat",
  },
  {
    id: "cucosane",
    name: "Cucosane",
    x: 920,
    y: 990,
    text: "Cucosane гордо обходит свой собственный домик.",
    kind: "rooster",
  },
  {
    id: "totosha",
    name: "Totosha",
    x: 1690,
    y: 800,
    text: "Totosha перелетает с веточки на веточку и иногда гостит на ладони Ирины.",
    kind: "background",
  },
  {
    id: "hedgehog",
    name: "Ёжик",
    x: 1810,
    y: 1370,
    text: "Ёжик шуршит в траве. Лучше смотреть тихонько, не мешая.",
    kind: "hedgehog",
  },
  {
    id: "grey",
    name: "Серый гость",
    x: 1510,
    y: 950,
    text: "Серый гость дремлет в тёплой траве.",
    kind: "cat",
  },
  {
    id: "riki",
    name: "Рики",
    x: 2560,
    y: 1240,
    text: "Рики рад встрече и предлагает поиграть.",
    kind: "dog",
  },
  {
    id: "hen1",
    name: "Курочка",
    x: 620,
    y: 850,
    text: "Курочка нашла особенно хорошее зёрнышко.",
    kind: "hen",
  },
  {
    id: "hen2",
    name: "Курочка",
    x: 760,
    y: 870,
    text: "Тихое «ко-ко» звучит почти как приветствие.",
    kind: "hen",
  },
  {
    id: "irina",
    name: "Ирина",
    x: 3160,
    y: 1080,
    text: "Ирина протягивает ладонь.",
    kind: "human",
  },
];
export const props: Point[] = [
  yardDoorProp,
  {
    id: "cucosane-house",
    name: "Домик Cucosane",
    x: 850,
    y: 1030,
    text: "Собственный домик Cucosane. Внутри пахнет сухим сеном.",
    kind: "look",
  },
  {
    id: "seed",
    name: "Зёрнышки",
    x: 1040,
    y: 1090,
    text: "Хрустящее зёрнышко. Маленькое счастье.",
    kind: "eat",
  },
  {
    id: "water",
    name: "Свежая вода",
    x: 1900,
    y: 1120,
    text: "Прохладная капелька блестит на клюве.",
    kind: "drink",
  },
  {
    id: "branch",
    name: "Веточка",
    x: 1680,
    y: 780,
    text: "Можно отдохнуть на веточке.",
    kind: "perch",
  },
];
export const initialStory = (): StoryState => ({
  version: 1,
  x: 240,
  y: 1510,
  height: 0,
  vx: 0,
  vy: 0,
  lift: 0,
  facing: 1,
  elapsed: 0,
  time: 9,
  found: ["porch"],
  met: [],
  action: "idle",
  actionUntil: 0,
  completed: false,
  memories: [],
  npcDelays: {},
  yardDoorOpen:false,
});
export const distance = (
  a: { x: number; y: number },
  b: { x: number; y: number },
) => Math.hypot(a.x - b.x, a.y - b.y);
export function canWalk(x: number, y: number) {
  return (
    x > 85 &&
    x < 3515 &&
    y > 670 &&
    y < 1660 &&
    !(x > 2900 && y < 840) &&
    !(x > 770 && x < 930 && y > 870 && y < 980) &&
    !(((x - 2260) / 300) ** 2 + ((y - 990) / 130) ** 2 < 1)
  );
}
export function safeLanding(x: number, y: number) {
  if (canWalk(x, y)) return { x, y };
  for (let r = 10; r < 650; r += 10)
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2,
        nx = x + Math.cos(a) * r,
        ny = y + Math.sin(a) * r;
      if (canWalk(nx, ny)) return { x: nx, y: ny };
    }
  return { x: 240, y: 1510 };
}
export function stepStory(s: StoryState, keys: Set<string>, dt: number) {
  const h = Math.max(0, Math.min(0.05, dt));
  s.elapsed += h;
  s.time = (s.time + h / 100) % 24;
  let dx =
      Number(keys.has("d") || keys.has("arrowright")) -
      Number(keys.has("a") || keys.has("arrowleft")),
    dy =
      Number(keys.has("s") || keys.has("arrowdown")) -
      Number(keys.has("w") || keys.has("arrowup"));
  const n = Math.hypot(dx, dy);
  if (n) {
    dx /= n;
    dy /= n;
    if (s.actionUntil > s.elapsed) {
      s.actionUntil = 0;
      s.action = "idle";
    }
  }
  const flying = s.height > 1 || keys.has(" ");
  const speed = flying ? 295 : keys.has("shift") ? 220 : 145,
    k = 1 - Math.exp(-h * 9);
  s.vx += (dx * speed - s.vx) * k;
  s.vy += (dy * speed - s.vy) * k;
  if (Math.abs(s.vx) > 8) s.facing = s.vx > 0 ? 1 : -1;
  const nx = s.x + s.vx * h,
    ny = s.y + s.vy * h;
  if (flying || canWalk(nx, s.y)) s.x = Math.max(86, Math.min(3514, nx));
  else s.vx = 0;
  if (flying || canWalk(s.x, ny)) s.y = Math.max(671, Math.min(1659, ny));
  else s.vy = 0;
  if (
    s.action === "perch" &&
    (keys.has(" ") || keys.has("q"))
  ) {
    s.actionUntil = 0;
    s.action = "idle";
  }
  const perched =
    s.action === "perch" &&
    s.actionUntil > s.elapsed &&
    !keys.has(" ") &&
    !keys.has("q");
  if (perched) {
    s.height = 100;
    s.lift = 0;
    s.vx = s.vy = 0;
  } else {
    const liftTarget = keys.has(" ")
      ? 155
      : keys.has("q")
        ? -185
        : -32;
    s.lift += (liftTarget - s.lift) * (1 - Math.exp(-h * 6));
    s.height = Math.max(0, Math.min(390, s.height + s.lift * h));
  }
  if (s.height === 0) {
    s.lift = 0;
    if (!canWalk(s.x, s.y)) {
      Object.assign(s, safeLanding(s.x, s.y));
      s.vx = s.vy = 0;
    }
  }
  if (s.actionUntil <= s.elapsed)
    s.action = s.height > 1 ? "fly" : n ? "walk" : "idle";
  const discoveries: string[] = [];
  for (const p of places)
    if (distance(s, p) < 135 && !s.found.includes(p.id)) {
      s.found.push(p.id);
      discoveries.push(p.id);
    }
  const totosha = cast.find((a) => a.id === "totosha")!;
  if (distance(s, totosha) < 150 && !s.met.includes("totosha"))
    s.met.push("totosha");
  return discoveries;
}
export function validateStory(raw: unknown): StoryState {
  const r = raw as Partial<StoryState>;
  if (
    !r ||
    r.version !== 1 ||
    !Number.isFinite(r.x) ||
    !Number.isFinite(r.y) ||
    r.x! < 86 ||
    r.x! > 3514 ||
    r.y! < 671 ||
    r.y! > 1659
  )
    throw Error("Этот файл не похож на сохранение сада.");
  const s = initialStory();
  Object.assign(s, {
    x: r.x,
    y: r.y,
    height: Math.max(0, Math.min(390, Number(r.height) || 0)),
    time: Number.isFinite(r.time) ? ((r.time! % 24) + 24) % 24 : 9,
    found: Array.isArray(r.found)
      ? r.found.filter((id) => places.some((p) => p.id === id))
      : [],
    met: Array.isArray(r.met)
      ? r.met.filter((id) => [...cast, ...props].some((p) => p.id === id))
      : [],
    completed: r.completed === true,
    memories: Array.isArray(r.memories)
      ? [
          ...new Set(
            r.memories.filter(
              (m) =>
                typeof m === "string" &&
                cast.some(
                  (a) =>
                    m.startsWith(a.id + ":") &&
                    encounterActions(a.kind || "cat").some(
                      (c) => m === a.id + ":" + c.id,
                    ),
                ),
            ),
          ),
        ]
      : [],
    npcDelays: {},
    yardDoorOpen:r.yardDoorOpen===true,
  });
  if (!s.height && !canWalk(s.x, s.y)) {
    Object.assign(s, safeLanding(s.x, s.y));
  }
  return s;
}
export function quietNpcClocks(
  s: StoryState,
  dt: number,
  weather: string,
  heldTarget?: string,
) {
  if (weather !== "rain" && s.time >= 6 && s.time <= 20) return;
  for (const a of cast)
    if (a.id !== heldTarget)
      s.npcDelays[a.id] = (s.npcDelays[a.id] || 0) + Math.max(0, dt) * 0.65;
}
export const actorTime = (s: StoryState, id: string) =>
  Math.max(0, s.elapsed - (s.npcDelays[id] || 0));
export function actorPose(
  a: Point,
  time: number,
  weather = "clear",
  hour = 12,
) {
  const p = routine(a, time, cast, weather, hour),
    before = routine(a, Math.max(0, time - 0.05), cast, weather, hour),
    after = routine(a, time + 0.05, cast, weather, hour),
    vx = (after.x - before.x) / 0.1;
  return {
    ...p,
    direction: p.planted ? 1 : Math.abs(vx) > 0.7 ? Math.sign(vx) : 0,
  };
}
export function actorSprite(
  a: Point,
  time: number,
  weather = "clear",
  hour = 12,
) {
  const pose = actorPose(a, time, weather, hour);
  if (a.kind === "background" && pose.airHeight > 2) return "totosha-flight";
  if (a.kind === "human" && walkingEnabled.has(a.id)) return "irina-walk";
  if (a.id === "huigi" && pose.funny) return "huigi-funny";
  if (a.id === "riki" && pose.planted) return "riki-rest";
  if (walkingEnabled.has(a.id) && (pose.walkBlend > 0 || pose.activityProgress > 0)) return a.id + "-walk";
  return a.id;
}
export function nearest(s: StoryState, weather = "clear", excluded: string[] = [], overrides?: Record<string,{x:number;y:number}>) {
  return [
    ...cast.map((a) => ({
      ...a,
      ...actorPose(a, actorTime(s, a.id), weather, s.time),
      ...overrides?.[a.id],
    })),
    ...props,
  ]
    .filter((p) => !excluded.includes(p.id) && distance(s, p) < 115)
    .sort((a, b) => distance(s, a) - distance(s, b))[0];
}
