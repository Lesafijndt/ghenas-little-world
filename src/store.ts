import { create } from "zustand";
import { readPreferences } from "./preferences";
import {
  defaults,
  initialSim,
  type BirdStyle,
  type Weather,
} from "./simulation";
export const sim = initialSim();
export const keys = new Set<string>();
export type Panel =
  | "menu"
  | "pause"
  | "journal"
  | "settings"
  | "customize"
  | "references"
  | "controls"
  | "actions"
  | "irina"
  | null;
export type GameState = {
  started: boolean;
  panel: Panel;
  photo: boolean;
  style: BirdStyle;
  weather: Weather;
  quality: string;
  human: boolean;
  reduced: boolean;
  camera: number;
  muted: boolean;
  volumes: number[];
  set: (v: Partial<GameState>) => void;
};
export const useGame = create<GameState>((set) => ({
  started: false,
  panel: "menu",
  photo: false,
  style: defaults,
  weather: "Clear",
  camera: 0,
  ...readPreferences(),
  set: (v) => set(v),
}));

useGame.subscribe((state, previous) => {
  if (
    state.quality !== previous.quality ||
    state.human !== previous.human ||
    state.reduced !== previous.reduced ||
    state.muted !== previous.muted ||
    state.volumes !== previous.volumes
  )
    try {
      localStorage.setItem(
        "little-wings-preferences-v1",
        JSON.stringify({
          quality: state.quality,
          human: state.human,
          reduced: state.reduced,
          muted: state.muted,
          volumes: state.volumes,
        }),
      );
    } catch {}
});
