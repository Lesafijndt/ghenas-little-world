import type { Encounter } from "./encounters";
export const portraitFamily = { base: "/storybook/veil-square-portrait.webp" };
export const encounterScenes = {
  scratch: "/storybook/veiled-scene-scratch.webp",
  kiss: "/storybook/veiled-scene-kiss.webp",
  hand: "/storybook/veiled-scene-hand.webp",
  feed: "/storybook/veiled-scene-feed.webp",
  whisper: "/storybook/veiled-scene-whisper.webp",
  nap: "/storybook/veiled-scene-nap.webp",
  greet: "/storybook/veiled-scene-greet.webp",
  stretch: "/storybook/veiled-scene-stretch.webp",
};
export function portraitStage(e: Encounter | null) {
  const kind = e?.targetId === "irina" && e.kind in encounterScenes ? e.kind as keyof typeof encounterScenes : null;
  return {
    expression: kind ? "scene-" + kind : "portrait",
    blend: e ? Math.max(0, Math.min(1, (e.elapsed - .7) * 1.8, (e.duration - e.elapsed) * 2)) : 0,
    url: kind ? encounterScenes[kind] : portraitFamily.base,
  };
}
// A missing action scene is a required-art loading error, never a different face/action fallback.
export function activePortrait(e: Encounter | null, _images: Map<string, unknown>) {
  return portraitStage(e);
}
