export type Preferences = {
  quality: string;
  human: boolean;
  reduced: boolean;
  muted: boolean;
  volumes: number[];
};
export const defaultPreferences: Preferences = {
  quality: "high",
  human: true,
  reduced: false,
  muted: false,
  volumes: [0.45, 0.25, 0.5, 0.6],
};
export function validatePreferences(raw: unknown): Preferences {
  const value =
    raw && typeof raw === "object" ? (raw as Partial<Preferences>) : {};
  return {
    quality: ["low", "medium", "high"].includes(value.quality || "")
      ? value.quality!
      : "high",
    human: typeof value.human === "boolean" ? value.human : true,
    reduced: typeof value.reduced === "boolean" ? value.reduced : false,
    muted: typeof value.muted === "boolean" ? value.muted : false,
    volumes: defaultPreferences.volumes.map((v, i) =>
      typeof value.volumes?.[i] === "number" &&
      Number.isFinite(value.volumes[i])
        ? Math.min(1, Math.max(0, value.volumes[i]))
        : v,
    ),
  };
}
export function readPreferences(): Preferences {
  try {
    return validatePreferences(
      JSON.parse(localStorage.getItem("little-wings-preferences-v1") || "null"),
    );
  } catch {
    return { ...defaultPreferences, volumes: [...defaultPreferences.volumes] };
  }
}
