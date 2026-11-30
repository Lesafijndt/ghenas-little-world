import { companionState, type AnimalKind } from "./behavior";
export const cast: {
  kind: AnimalKind;
  index: number;
  name: string;
  home: [number, number, number];
}[] = [
  ...["Huigi", "Ksiusha", "Niunea", "Silvestru", "Visiting cat", "Kesha"].map(
    (name, index) => ({
      kind: "cat" as const,
      index,
      name,
      home: [12 + (index % 3) * 2, 0, -1 + Math.floor(index / 3) * 3] as [
        number,
        number,
        number,
      ],
    }),
  ),
  { kind: "dog", index: 0, name: "Riki", home: [-8, 0, 5] },
  { kind: "human", index: 0, name: "Irina", home: [-6, 0, -6] },
];
export function nearbyCompanion(
  player: { x: number; z: number },
  elapsed: number,
  time: number,
  rain: boolean,
  human: boolean,
) {
  return cast
    .filter((c) => human || c.kind !== "human")
    .map((c) => ({
      ...c,
      ...companionState(c.kind, c.index, elapsed, time, rain, player, c.home),
    }))
    .filter((c) => Math.hypot(player.x - c.x, player.z - c.z) < 2.8)
    .sort(
      (a, b) =>
        Math.hypot(player.x - a.x, player.z - a.z) -
        Math.hypot(player.x - b.x, player.z - b.z),
    )[0];
}
