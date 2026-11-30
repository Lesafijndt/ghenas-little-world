import type { Point, StoryState } from "./simulation";
export type EncounterAction = {
  id: string;
  label: string;
  duration: number;
  pose: string;
  caption: string;
};
const action = (
  id: string,
  label: string,
  duration: number,
  pose: string,
  caption: string,
): EncounterAction => ({ id, label, duration, pose, caption });
export const irinaActions = [
  action(
    "scratch",
    "Почесать хохолок",
    8,
    "rest",
    "Тихое прикосновение к хохолку.",
  ),
  action("kiss", "Поцелуй", 6, "ghena", "Гена тянется к знакомому лицу."),
  action("hand", "Посидеть на руке", 12, "rest", "На ладони спокойно и тепло."),
  action(
    "feed",
    "Зёрнышко с ладони",
    8,
    "ghena",
    "Одно зёрнышко — и ещё немного тишины.",
  ),
  action(
    "whisper",
    "Тихо перекликнуться",
    7,
    "ghena",
    "Гена тихонько чирикает на знакомой ладони.",
  ),
  action(
    "nap",
    "Вздремнуть рядом",
    12,
    "rest",
    "Можно ненадолго прикрыть глаза.",
  ),
  action("greet", "Поздороваться", 7, "ghena", "С возвращением!"),
  action(
    "stretch",
    "Потянуться на ладони",
    8,
    "flight",
    "Хорошо расправить крылья рядом со своим человеком.",
  ),
];
const menus: Record<string, EncounterAction[]> = {
  cat: [
    action(
      "greet",
      "Поздороваться",
      5,
      "ghena",
      "Осторожный взгляд и тёплый привет.",
    ),
    action(
      "sun",
      "Посидеть на солнышке",
      9,
      "rest",
      "Кажется, здесь особенно тёплый луч.",
    ),
    action(
      "whiskers",
      "Рассмотреть усы",
      6,
      "ghena",
      "Усы чуть заметно шевелятся.",
    ),
  ],
  dog: [
    action("greet", "Поздороваться", 5, "ghena", "Хвост отвечает раньше слов."),
    action(
      "tail",
      "Понаблюдать за хвостом",
      7,
      "ghena",
      "Пушистый хвост не умеет скрывать радость.",
    ),
    action(
      "stroll",
      "Побыть рядом на тропинке",
      9,
      "rest",
      "Немного времени рядом с другом.",
    ),
    action(
      "call",
      "Тихонько позвать",
      6,
      "ghena",
      "Короткое чириканье привлекает внимание.",
    ),
  ],
  hen: [
    action(
      "greet",
      "Поздороваться",
      5,
      "ghena",
      "Курочка на миг поднимает голову.",
    ),
    action(
      "seeds",
      "Поклевать рядом",
      7,
      "ghena",
      "У каждого — своё маленькое зёрнышко.",
    ),
    action(
      "watch",
      "Понаблюдать за клеванием",
      8,
      "rest",
      "У завтрака есть собственный ритм.",
    ),
  ],
  rooster: [
    action(
      "greet",
      "Поздороваться",
      5,
      "ghena",
      "Cucosane гордо расправляет перья.",
    ),
    action(
      "house",
      "Побыть у домика",
      8,
      "rest",
      "Свой домик, сухое сено и солнечный порог.",
    ),
    action(
      "crest",
      "Полюбоваться гребешком",
      6,
      "ghena",
      "Гребешок словно маленькая красная корона.",
    ),
  ],
  hedgehog: [
    action(
      "watch",
      "Тихо понаблюдать",
      8,
      "rest",
      "Лучше дать маленькому путнику немного места.",
    ),
    action(
      "nose",
      "Рассмотреть нос",
      6,
      "ghena",
      "Нос ищет что-то важное среди травинок.",
    ),
    action(
      "quiet",
      "Посидеть тихонько",
      9,
      "rest",
      "Можно просто смотреть, не мешая.",
    ),
  ],
  background: [
    action(
      "watch",
      "Понаблюдать издали",
      7,
      "rest",
      "Totosha остаётся на своей веточке.",
    ),
    action(
      "call",
      "Перекликнуться",
      6,
      "ghena",
      "Два птичьих взгляда встречаются среди листьев.",
    ),
    action(
      "quiet",
      "Отдохнуть неподалёку",
      9,
      "rest",
      "У каждого — своя веточка, у обоих — один сад.",
    ),
  ],
};
export const encounterActions = (kind: string) =>
  kind === "human" ? irinaActions : menus[kind] || menus.cat;
export type Encounter = {
  kind: string;
  targetId: string;
  elapsed: number;
  duration: number;
  origin: { x: number; y: number; height: number };
  target: { x: number; y: number };
  label: string;
  caption: string;
  pose: string;
};
export function createEncounter(
  s: StoryState,
  target: Point,
  choice: string,
): Encounter | null {
  const option = encounterActions(target.kind || "cat").find(
    (a) => a.id === choice,
  );
  if (
    !option ||
    s.height > 25 ||
    Math.hypot(s.x - target.x, s.y - target.y) > 135
  )
    return null;
  return {
    kind: option.id,
    targetId: target.id,
    elapsed: 0,
    duration: option.duration,
    origin: { x: s.x, y: s.y, height: s.height },
    target: { x: target.x, y: target.y },
    label: option.label,
    caption: option.caption,
    pose: option.pose,
  };
}
export function advanceEncounter(e: Encounter, dt: number, move: boolean) {
  if (move) return "cancel";
  e.elapsed = Math.min(e.duration, e.elapsed + Math.max(0, Math.min(0.1, dt)));
  return e.elapsed >= e.duration ? "complete" : "active";
}
export function encounterProgress(e: Encounter) {
  const t = e.elapsed;
  return {
    approach: Math.min(1, t / 1.25),
    settle: Math.min(1, Math.max(0, (e.duration - t) / 1.2)),
    phase: t < 1.25 ? "approach" : t > e.duration - 1.2 ? "return" : "contact",
  };
}
export const memoryId = (e: Encounter) => `${e.targetId}:${e.kind}`;
