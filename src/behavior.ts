export type AnimalKind = "cat" | "dog" | "hen" | "human";
export type AnimalMood =
  | "rest"
  | "wander"
  | "groom"
  | "stretch"
  | "investigate"
  | "water"
  | "peck"
  | "shelter";
export function companionState(
  kind: AnimalKind,
  index: number,
  elapsed: number,
  time: number,
  rain: boolean,
  player: { x: number; z: number },
  home: [number, number, number],
) {
  const t = elapsed * 0.32 + index * 1.71;
  const night = time < 6 || time > 20;
  const shelter = night || rain;
  const phase = Math.floor(elapsed / (kind === "dog" ? 9 : 12) + index * 2) % 7;
  let mood: AnimalMood = shelter
    ? "shelter"
    : phase === 0
      ? "rest"
      : phase === 1
        ? "groom"
        : phase === 2
          ? "stretch"
          : kind === "hen"
            ? "peck"
            : kind === "human" && phase === 3
              ? "water"
              : "wander";
  let x = home[0],
    z = home[2];
  if (shelter) {
    x =
      kind === "hen"
        ? 14 + index * 0.5
        : kind === "human"
          ? -2
          : 9 + index * 0.7;
    z = kind === "hen" ? 15.5 : kind === "human" ? -8.8 : -7.5;
  } else if (mood === "wander" || mood === "peck" || mood === "water") {
    x += Math.sin(t) * 1.8;
    z += Math.cos(t * 0.8) * 1.3;
  }
  const nearby = Math.hypot(player.x - x, player.z - z) < 3;
  if (nearby && !shelter && mood !== "rest") {
    mood = "investigate";
    x += (player.x - x) * 0.13;
    z += (player.z - z) * 0.13;
  }
  return {
    x,
    z,
    mood,
    nearby,
    resting: mood === "rest" || mood === "shelter",
    yaw: nearby
      ? Math.atan2(player.x - x, player.z - z)
      : Math.atan2(Math.cos(t), -Math.sin(t * 0.8)),
  };
}
