import { hasReservedModifier } from "./storybook/input";
import { t, ru, nameRu, weatherRu, safeError } from "./ru";
import { birdClearance } from "./dimensions";
import { useEffect, useRef, useState, Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { World, cameraOrbit } from "./World";
import { cameraDebug } from "./camera";
import { sim, keys, useGame, type Panel } from "./store";
import {
  places,
  saveData,
  validateSave,
  type BirdStyle,
  type Weather,
} from "./simulation";
import {
  startAudio,
  chirp,
  audioLevel,
  suspendAudio,
  resumeAudio,
  playLocalAudio,
  effect,
  playRecording,
  forgetRecording,
} from "./audio";
import {
  references,
  importReference,
  removeReference,
  beginReferenceBatch,
  isReferenceBatchCurrent,
  type Reference,
} from "./references";
import "./style.css";
import { nearbyCompanion } from "./cast";
import {
  actors,
  nearbyActor,
  visit,
  beginVisit,
  endVisit,
  saveableSim,
} from "./interactions";
import { setAudioPaused, audioStatus } from "./audio";
import { wingDebug } from "./flight";
import { ActorNames } from "./NameLabels";
const SAVE = "little-wings-save-v1";
function persist() {
  localStorage.setItem(
    SAVE,
    JSON.stringify(
      saveData(
        saveableSim(sim),
        useGame.getState().style,
        useGame.getState().weather,
      ),
    ),
  );
}
function load() {
  const value = localStorage.getItem(SAVE);
  if (!value) throw Error(t("No saved garden yet."));
  const data = validateSave(JSON.parse(value));
  endVisit(sim);
  Object.assign(sim, data.sim);
  useGame.getState().set({ style: data.style, weather: data.weather });
}
function action(name: string) {
  sim.action = name;
  sim.actionTime = name === "sleep" ? 20 : 3;
  if (name === "hop" && !sim.flying) {
    sim.vy = 4;
    sim.perched = false;
  }
  if (name === "hop") effect();
  if (name === "chirp" || name === "scream")
    chirp(
      name === "scream",
      useGame.getState().muted ? 0 : useGame.getState().volumes[2],
    );
}
function interact() {
  if (visit.current) {
    endVisit(sim);
    return t("Back on little wings. You can move or land whenever you like.");
  }
  const irina = actors.get("Irina");
  if (irina && Math.hypot(irina.x - sim.x, irina.z - sim.z) < 2.8) {
    keys.clear();
    useGame.getState().set({ panel: "irina" });
    return t("A gentle hello to Irina.");
  }
  const state = useGame.getState(),
    friend = nearbyCompanion(
      sim,
      sim.elapsed,
      sim.time,
      state.weather === "Rain",
      state.human,
    );
  if (friend) {
    action("happy");
    chirp(false, state.muted ? 0 : state.volumes[2] * 0.5);
    return friend.name === "Irina"
      ? t("Irina offers a gentle hello.")
      : nameRu(friend.name) + t(" answers with a curious, friendly look.");
  }
  const place = places.reduce((a, b) =>
    Math.hypot(sim.x - a.x, sim.z - a.z) < Math.hypot(sim.x - b.x, sim.z - b.z)
      ? a
      : b,
  );
  if (Math.hypot(sim.x - place.x, sim.z - place.z) < 3) {
    action(
      place.id === "seeds"
        ? "eat"
        : place.id === "pond"
          ? "drink"
          : place.id === "cats"
            ? "happy"
            : "curious",
    );
    return place.id === "seeds"
      ? t("A lovely little snack.")
      : place.id === "pond"
        ? t("A cool sip of water.")
        : t("A quiet hello. The garden says hello back.");
  }
  action("chirp");
  return t("A little hello to the garden.");
}
class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="webgl-error">
        <h2>{t("The garden needs WebGL")}</h2>
        <p>
          {t("Try a browser with hardware acceleration enabled, then reload.")}
        </p>
        <button onClick={() => location.reload()}>{t("Try again")}</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function ReferenceManager({ notify }: { notify: (s: string) => void }) {
  const [items, setItems] = useState<Reference[]>([]),
    [busy, setBusy] = useState(false),
    [target, setTarget] = useState<keyof BirdStyle>("flowers"),
    [rights, setRights] = useState(false);
  const file = useRef<HTMLInputElement>(null),
    folder = useRef<HTMLInputElement>(null);
  const refresh = () =>
    references()
      .then(setItems)
      .catch(() =>
        notify(t("Local reference storage is unavailable in this browser.")),
      );
  useEffect(() => {
    void refresh();
  }, []);
  async function select(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    let count = 0;
    const failures: string[] = [];
    const batch = beginReferenceBatch();
    for (const f of Array.from(files).slice(0, 60)) {
      if (!isReferenceBatchCurrent(batch)) break;
      try {
        if (await importReference(f, batch)) count++;
      } catch (e) {
        failures.push(safeError(e));
      }
    }
    if (!isReferenceBatchCurrent(batch)) {
      setBusy(false);
      return;
    }
    await refresh();
    setBusy(false);
    notify(
      failures.length
        ? `${failures[0]}${count ? ` Ещё ${count} фото сохранено на устройстве.` : ""}`
        : `Сохранено фото: ${count}. Служебные файлы пропущены.`,
    );
  }
  return (
    <>
      <p>
        {t(
          "Private by design. Photos stay on this device. Only downscaled, re-encoded thumbnails and sampled colors are stored in IndexedDB. Originals and metadata are discarded; EXIF/GPS is never inspected.",
        )}
      </p>
      <div className="row">
        <button onClick={() => file.current?.click()} disabled={busy}>
          {t("＋ Choose images")}
        </button>
        <button onClick={() => folder.current?.click()} disabled={busy}>
          {t("Import Takeout folder")}
        </button>
        <button
          className="subtle"
          disabled={busy}
          onClick={async () => {
            try {
              await removeReference();
              await refresh();
              notify(t("Local references cleared."));
            } catch (e) {
              notify(safeError(e));
            }
          }}
        >
          {t("Clear all")}
        </button>
      </div>
      <input
        ref={file}
        hidden
        type="file"
        disabled={busy}
        multiple
        accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
        onChange={(e) => void select(e.target.files)}
      />
      <input
        ref={folder}
        hidden
        type="file"
        disabled={busy}
        multiple
        {...({ webkitdirectory: "" } as any)}
        onChange={(e) => void select(e.target.files)}
      />
      <p className="note">
        {t(
          "JPEG, PNG, WebP, and HEIC when your browser supports it. No cloud connector, ZIP import, or semantic AI analysis. Folder imports skip JSON sidecars. Up to 60 images per selection.",
        )}
      </p>
      <label>
        {t("Apply sampled color to")}{" "}
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value as keyof BirdStyle)}
        >
          {[
            "body",
            "face",
            "cheek",
            "wing",
            "crest",
            "grass",
            "flowers",
            "cat",
            "dog",
            "outfit",
          ].map((v) => (
            <option key={v} value={v}>
              {(ru.targets as Record<string, string>)[v] || v}
            </option>
          ))}
        </select>
      </label>
      {busy && <p role="status">{t("Making private thumbnails…")}</p>}
      <div className="references">
        {items.map((item) => (
          <article key={item.id}>
            <img src={item.data} alt={`Локальный образец ${item.name}`} />
            <strong>{item.name}</strong>
            <div className="swatches">
              {item.palette.map((c) => (
                <button
                  key={c}
                  title={`Применить ${c}: ${(ru.targets as Record<string, string>)[target] || target}`}
                  aria-label={`Применить ${c}: ${(ru.targets as Record<string, string>)[target] || target}`}
                  style={{ background: c }}
                  onClick={() => {
                    const state = useGame.getState();
                    state.set({ style: { ...state.style, [target]: c } });
                    notify(
                      `Цвет изменён: ${(ru.targets as Record<string, string>)[target] || target}.`,
                    );
                  }}
                />
              ))}
            </div>
            <label>
              {t("Inspiration tags")}{" "}
              <select
                defaultValue=""
                onChange={(e) =>
                  notify(
                    `Подсказка: ${(ru.tags as Record<string, string>)[e.target.value] || e.target.value}. Цвета можно выбрать выше.`,
                  )
                }
              >
                <option value="">{t("Choose a manual tag")}</option>
                {["trees", "flowers", "fence", "cottage", "animals"].map(
                  (t) => (
                    <option key={t} value={t}>
                      {(ru.tags as Record<string, string>)[t] || t}
                    </option>
                  ),
                )}
              </select>
            </label>
            <button
              className="subtle"
              disabled={busy}
              onClick={async () => {
                try {
                  await removeReference(item.id);
                  await refresh();
                } catch (e) {
                  notify(safeError(e));
                }
              }}
            >
              {t("Remove")}
            </button>
          </article>
        ))}
      </div>
      <h3>{t("Your own bird sounds")}</h3>
      <div className="row">
        <button
          onClick={() => {
            if (!playRecording())
              notify(t("Import a local recording first, and turn sound on."));
          }}
        >
          {t("Play local recording")}
        </button>
        <button
          className="subtle"
          onClick={() => {
            forgetRecording();
            notify(t("Session recording forgotten."));
          }}
        >
          {t("Forget recording")}
        </button>
      </div>
      <p className="note">
        {t(
          "Optional recording preview, session only. Nothing is uploaded or retained. Bundled natural cockatiel calls remain available.",
        )}
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => setRights(e.target.checked)}
        />{" "}
        {t("I own this recording or have permission to use it.")}
      </label>
      <label className="file-button" htmlFor="bird-recording">
        {t("Choose local bird recording")}
      </label>
      <input
        id="bird-recording"
        hidden
        aria-label={t("Choose local bird recording")}
        disabled={!rights}
        type="file"
        accept="audio/*"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f)
            try {
              const duration = await playLocalAudio(f);
              notify(
                `Играет локальная запись: ${duration.toFixed(1)} сек. Только в этом сеансе.`,
              );
            } catch {
              notify(
                t(
                  "Could not decode this audio. Use a browser-supported recording under 30 seconds.",
                ),
              );
            }
        }}
      />
    </>
  );
}
const controlRows = [
  ["W A S D", t("Move relative to your camera")],
  ["Shift", t("Run on the ground")],
  ["Space", t("Take off / hold to climb")],
  [t("Q"), t("Descend / land softly")],
  ["H", t("Little ground hop")],
  ["E", t("Eat, drink, greet; near Irina: scratches, kiss or hand perch")],
  ["C / Shift C", t("Chirp / big happy call")],
  [t("Drag / wheel"), t("Orbit / zoom the camera")],
  ["V", t("Follow → close → overhead → free")],
  ["F / Escape", t("Photo mode / pause")],
];
function App() {
  const state = useGame();
  useEffect(() => {
    if (!state.human) endVisit(sim);
  }, [state.human]);
  const [tick, setTick] = useState(0),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [hasSave, setHasSave] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined),
    lastEvent = useRef(""),
    lastFound = useRef(0);
  const notify = (text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 5000);
  };
  const panel = (value: Panel) => {
    keys.clear();
    state.set({ panel: value });
  };
  const start = (continued = false) => {
    if (continued)
      try {
        load();
      } catch (e) {
        setError(safeError(e));
        return;
      }
    startAudio();
    state.set({ started: true, panel: null });
    notify(t("Welcome home, little one. Hold Space to take flight."));
  };
  useEffect(() => {
    try {
      setHasSave(!!localStorage.getItem(SAVE));
    } catch {}
    const id = setInterval(() => {
      setTick((v) => v + 1);
      if (sim.event && lastEvent.current !== sim.event) {
        lastEvent.current = sim.event;
        notify(sim.event);
      }
      if (sim.discovered.length > lastFound.current) {
        lastFound.current = sim.discovered.length;
        const p = places.find((p) => p.id === sim.discovered.at(-1));
        if (p) notify(`Открытие · ${p.name}`);
      }
    }, 500);
    const save = setInterval(() => {
      if (useGame.getState().started)
        try {
          persist();
          setHasSave(true);
        } catch {}
    }, 15000);
    return () => {
      clearInterval(id);
      clearInterval(save);
      clearTimeout(toastTimer.current);
    };
  }, []);
  useEffect(() => {
    setAudioPaused(!state.started || !!state.panel || state.photo);
  }, [state.started, state.panel, state.photo]);
  useEffect(() => {
    audioLevel(state.muted, state.volumes);
  }, [state.muted, state.volumes]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (hasReservedModifier(e)) { keys.clear(); return; }
      if (
        e.key !== "Escape" &&
        (e.target as HTMLElement).closest("input,select,textarea")
      )
        return;
      const st = useGame.getState(),
        k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown"].includes(k)) e.preventDefault();
      if (e.repeat) return;
      if (k === "escape") {
        if (visit.current && !st.panel && !st.photo) {
          endVisit(sim);
          keys.clear();
          return;
        }
        keys.clear();
        st.set(
          st.photo
            ? { photo: false }
            : { panel: st.panel ? (st.started ? null : "menu") : "pause" },
        );
        return;
      }
      if (st.panel || !st.started) return;
      if (
        !st.photo &&
        visit.current &&
        ["w", "a", "s", "d", " ", "q", "h"].includes(k)
      )
        endVisit(sim);
      if (k === "f") {
        keys.clear();
        st.set({ photo: !st.photo });
        return;
      }
      if (st.photo) return;
      if (k === "v") {
        st.set({ camera: (st.camera + 1) % 4 });
        return;
      }
      if (k === "c") action(e.shiftKey ? "scream" : "chirp");
      if (k === "h") action("hop");
      if (k === "e") notify(interact());
      keys.add(k);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const clear = () => keys.clear();
    const visibility = () => {
      keys.clear();
      if (document.hidden) suspendAudio();
      else if (useGame.getState().started) resumeAudio();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (import.meta.env.DEV || import.meta.env.VITE_TEST_API === "true") {
      (window as any).__LITTLE_WINGS__ = {
        snapshot: () =>
          structuredClone({
            sim,
            started: useGame.getState().started,
            panel: useGame.getState().panel,
            photo: useGame.getState().photo,
            weather: useGame.getState().weather,
            style: useGame.getState().style,
            visit: visit.current,
            actors: [...actors.values()],
            audio: audioStatus(),
            wings: wingDebug,
            camera: cameraDebug,
          }),
        teleport: (x: number, y: number, z: number) => {
          if (
            [x, y, z].every(Number.isFinite) &&
            Math.abs(x) < 23 &&
            Math.abs(z) < 23 &&
            y >= birdClearance &&
            y <= 13
          ) {
            Object.assign(sim, {
              x,
              y,
              z,
              vx: 0,
              vy: 0,
              vz: 0,
              flying: y > birdClearance + 0.05,
              perched: false,
            });
            return true;
          }
          return false;
        },
        trigger: (name: string) => {
          if (name === "discover")
            places.forEach((p) => {
              if (
                Math.hypot(sim.x - p.x, sim.z - p.z) < 3 &&
                !sim.discovered.includes(p.id)
              )
                sim.discovered.push(p.id);
            });
          else if (name === "interact") return interact();
          else if (
            [
              "feeding",
              "visitor",
              "butterflies",
              "rain",
              "car",
              "hush",
            ].includes(name)
          ) {
            sim.event = eventText[name];
            if (name === "rain") useGame.getState().set({ weather: "Rain" });
            notify(sim.event);
            return true;
          }
          return false;
        },
      };
      return () => {
        delete (window as any).__LITTLE_WINGS__;
      };
    }
  }, []);
  useEffect(() => {
    if (!state.panel) return;
    const dialog = document.querySelector<HTMLElement>("[role=dialog]");
    const previous = document.activeElement as HTMLElement;
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input:not([hidden]):not(:disabled),select,a[href],summary",
        ) || [],
      );
    const first = focusables()[0];
    first?.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (hasReservedModifier(e) || e.key !== "Tab") return;
      const list = focusables(),
        first = list[0],
        last = list.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      previous?.blur();
    };
  }, [state.panel]);
  const closest = places.reduce((a, b) =>
    Math.hypot(sim.x - a.x, sim.z - a.z) < Math.hypot(sim.x - b.x, sim.z - b.z)
      ? a
      : b,
  );
  const nearby = Math.hypot(sim.x - closest.x, sim.z - closest.z) < 3;
  const friend =
    nearbyActor(sim) ||
    nearbyCompanion(
      sim,
      sim.elapsed,
      sim.time,
      state.weather === "Rain",
      state.human,
    );
  const hour = Math.floor(sim.time),
    minute = Math.floor((sim.time % 1) * 60);
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const save = () => {
    try {
      persist();
      setHasSave(true);
      notify(t("Your garden is saved on this device."));
    } catch {
      notify(t("Storage is unavailable. Export a save file instead."));
    }
  };
  const download = () => {
    const canvas = document.querySelector("canvas");
    if (canvas) {
      const a = document.createElement("a");
      a.download = "little-wings-garden.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
      notify(t("Photograph saved."));
    }
  };
  return (
    <main className={state.photo ? "is-photo" : ""}>
      <div
        className="world"
        aria-label={t("Interactive 3D countryside garden")}
      >
        <Boundary>
          <World />
        </Boundary>
      </div>
      <ActorNames />
      {!state.photo && (
        <>
          <header className="topbar">
            <a
              className="brand"
              href="#"
              onClick={(e) => {
                e.preventDefault();
                panel(state.started ? "pause" : "menu");
              }}
            >
              <img
                className="ghena-mark"
                src="/ghena-box-illustration.png"
                alt={t("Ghena peeking from a cardboard box")}
              />{" "}
              {t("little wings")}
              <span className="brand-sub">{t("A GARDEN OF YOUR OWN")}</span>
            </a>
            {state.started && (
              <div className="world-status">
                <span>
                  {state.weather === "Rain"
                    ? "☂"
                    : hour > 19 || hour < 6
                      ? "☾"
                      : "☀"}
                </span>
                <strong>{time}</strong>
                <i /> {weatherRu(state.weather)}
                <span className="status-day">{t("· Day in the garden")}</span>
              </div>
            )}
            <div className="top-actions">
              {state.started && (
                <>
                  <button
                    aria-label={t("Open discovery journal")}
                    title={t("Journal")}
                    onClick={() => panel("journal")}
                  >
                    ♧<span>{t("Journal")}</span>
                    <em>{sim.discovered.length}/12</em>
                  </button>
                  <button
                    aria-label={t("Enter photo mode")}
                    title={t("Photo mode")}
                    onClick={() => {
                      keys.clear();
                      state.set({ photo: true });
                    }}
                  >
                    ▣<span>{t("Photo")}</span>
                  </button>
                  <button
                    aria-label={t("Pause game")}
                    onClick={() => panel("pause")}
                  >
                    Ⅱ
                  </button>
                </>
              )}
            </div>
          </header>
          {state.started && !state.panel && (
            <>
              <div className="location">
                <span>{t("YOU ARE HERE")}</span>
                <h2>{nearby ? closest.name : t("The open garden")}</h2>
                <p>
                  {sim.flying
                    ? t("On little wings")
                    : sim.perched
                      ? t("A lovely place to perch")
                      : t("Ghena’s little ordinary day.")}
                </p>
              </div>
              <div className="bottom-hud">
                <div className="controls-hint">
                  <kbd>W A S D</kbd>
                  {t("wander")}
                  <b>·</b> <kbd>SPACE</kbd>
                  {t("fly")} <b>·</b> <kbd>C</kbd>
                  {t("chirp")}{" "}
                  <button onClick={() => panel("controls")}>
                    {t("All controls ↗")}
                  </button>
                </div>
                <button
                  className="interaction"
                  onClick={() => notify(interact())}
                >
                  <kbd>E</kbd>
                  {friend
                    ? friend.name === "Irina"
                      ? t("Spend a moment with Irina")
                      : t("Say hello to ") + nameRu(friend.name)
                    : nearby
                      ? closest.id === "seeds"
                        ? t("Enjoy some seeds")
                        : closest.id === "pond"
                          ? t("Have a little drink")
                          : closest.id === "cats"
                            ? t("Say hello to the cats")
                            : t("Explore this little place")
                      : t("Say hello to the garden")}
                </button>
                <button
                  className="round"
                  aria-label={t("Open bird actions")}
                  onClick={() => panel("actions")}
                >
                  ♡
                </button>
              </div>
              <div className="mobile-controls">
                <div className="dpad">
                  {["w", "a", "s", "d"].map((k) => (
                    <button
                      key={k}
                      aria-label={`Движение ${k}`}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        keys.add(k);
                      }}
                      onPointerUp={() => keys.delete(k)}
                      onPointerCancel={() => keys.clear()}
                    >
                      {{ w: "↑", a: "←", s: "↓", d: "→" }[k]}
                    </button>
                  ))}
                </div>
                <div>
                  {[
                    [" ", t("Lift")],
                    ["q", t("Down")],
                  ].map(([k, n]) => (
                    <button
                      key={n}
                      onPointerDown={() => keys.add(k)}
                      onPointerUp={() => keys.delete(k)}
                      onPointerCancel={() => keys.clear()}
                    >
                      {n}
                    </button>
                  ))}
                  <button onClick={() => notify(interact())}>
                    {t("Greet")}
                  </button>
                  <button onClick={() => action("chirp")}>{t("Chirp")}</button>
                </div>
              </div>
            </>
          )}
        </>
      )}
      {visit.current && !state.panel && !state.photo && (
        <div className="visit-status" role="status">
          <strong>
            {visit.current.kind === "scratch"
              ? t("Gentle head scratches")
              : visit.current.kind === "kiss"
                ? t("A little kiss on the head")
                : t("Perched on Irina’s hand")}
          </strong>
          <span>{t("Move or press Escape to leave")}</span>
          <button onClick={() => endVisit(sim)}>
            {t("Finish this moment")}
          </button>
        </div>
      )}
      {state.photo && (
        <div className="photo-ui">
          <div>
            <span className="eyebrow">{t("A LITTLE MOMENT")}</span>
            <h2>{t("Through your eyes")}</h2>
            <p>{t("Drag to compose · scroll to zoom · the garden is still")}</p>
          </div>
          <div className="row">
            <button onClick={download}>{t("↓ Save photograph")}</button>
            <button
              className="light"
              onClick={() => state.set({ photo: false })}
            >
              {t("Leave photo mode")}
            </button>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <span>✧</span>
          {toast}
        </div>
      )}
      {state.panel && (
        <div
          className={`overlay ${state.panel === "menu" ? "menu-overlay" : ""}`}
        >
          <section
            className={`paper ${state.panel === "menu" ? "welcome" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={titles[state.panel]}
          >
            <div className="panel-heading">
              {state.panel !== "menu" && (
                <>
                  <div>
                    <span className="eyebrow">{t("LITTLE WINGS")}</span>
                    <h2>{titles[state.panel]}</h2>
                  </div>
                  <button
                    className="close"
                    aria-label={t("Close dialog")}
                    onClick={() => panel(state.started ? null : "menu")}
                  >
                    ×
                  </button>
                </>
              )}
            </div>
            {state.panel === "menu" ? (
              <>
                <span className="eyebrow">
                  {t("A SMALL BIRD. A WHOLE WORLD.")}
                </span>
                <img
                  className="menu-ghena"
                  src="/ghena-box-illustration.png"
                  alt={t("Ghena")}
                />
                <h1 aria-label={ru.title}>
                  {t("Little")}
                  <br />
                  <i>{t("Wings")}</i>
                  <span className="title-flourish">✧</span>
                </h1>
                <p className="welcome-copy">{ru.subtitle}</p>
                <div className="welcome-buttons">
                  <button className="primary" onClick={() => start(false)}>
                    {t("Start exploring")}
                    <span>→</span>
                  </button>
                  {hasSave && (
                    <button className="light" onClick={() => start(true)}>
                      {t("Continue your day")}
                    </button>
                  )}
                  <div className="row">
                    <button
                      className="text-button"
                      onClick={() => panel("controls")}
                    >
                      {t("How to play")}
                    </button>
                    <span>·</span>
                    <button
                      className="text-button"
                      onClick={() => panel("settings")}
                    >
                      {t("Settings")}
                    </button>
                  </div>
                </div>
                <div className="welcome-footer">
                  {t("MADE FOR SLOW AFTERNOONS")}
                  <span>✿</span>
                </div>
                {error && <p role="alert">{error}</p>}
              </>
            ) : null}
            {state.panel === "pause" && (
              <>
                <p className="intro">
                  {t("A little rest. Your garden will be here.")}
                </p>
                <div className="menu-grid">
                  <button className="primary" onClick={() => panel(null)}>
                    {t("Resume exploring →")}
                  </button>
                  <button onClick={save}>{t("Save your day")}</button>
                  <button
                    onClick={() => {
                      try {
                        load();
                        notify(t("Saved day restored."));
                        panel(null);
                      } catch (e) {
                        notify(safeError(e));
                      }
                    }}
                  >
                    {t("Load saved day")}
                  </button>
                  <button onClick={() => panel("customize")}>
                    {t("Your little flock")}
                  </button>
                  <button onClick={() => panel("references")}>
                    {t("Local inspirations")}
                  </button>
                  <button onClick={() => panel("settings")}>
                    {t("Garden settings")}
                  </button>
                  <button onClick={() => panel("controls")}>
                    {t("How to play")}
                  </button>
                  <button onClick={() => panel("journal")}>
                    {t("Discovery journal")}
                  </button>
                </div>
                <div className="row save-tools">
                  <button
                    className="text-button"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = URL.createObjectURL(
                        new Blob(
                          [
                            JSON.stringify(
                              saveData(
                                saveableSim(sim),
                                state.style,
                                state.weather,
                              ),
                              null,
                              2,
                            ),
                          ],
                          { type: "application/json" },
                        ),
                      );
                      a.download = "little-wings-save.json";
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                    }}
                  >
                    {t("Export save ↓")}
                  </button>
                  <label className="file-button">
                    {t("Import save ↑")}
                    <input
                      hidden
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file)
                          try {
                            if (file.size > 1024 * 1024)
                              throw Error(
                                t("Choose a save file smaller than 1 MB."),
                              );
                            const v = validateSave(
                              JSON.parse(await file.text()),
                            );
                            endVisit(sim);
                            Object.assign(sim, v.sim);
                            state.set({ style: v.style, weather: v.weather });
                            notify(t("Imported your saved garden."));
                          } catch (e) {
                            notify(safeError(e));
                          }
                      }}
                    />
                  </label>
                </div>
              </>
            )}
            {state.panel === "controls" && (
              <>
                <p className="intro">
                  {t(
                    "There is no score, no hurry, and nowhere you have to be.",
                  )}
                </p>
                <div className="control-list">
                  {controlRows.map(([key, desc]) => (
                    <div key={key}>
                      <kbd>{key}</kbd>
                      <span>{desc}</span>
                    </div>
                  ))}
                </div>
                <p className="note">
                  {t(
                    "Land gently on the feeding table, bench, walnut branch, or front fence to perch. Free camera uses WASD, Space and Q independently of your bird; drag to look. On touch screens, use the movement pad and Lift / Down buttons. Open ♡ for preening, stretching, and other little rituals.",
                  )}
                </p>
                <button
                  className="primary"
                  onClick={() => (state.started ? panel(null) : start())}
                >
                  {t("Let’s explore →")}
                </button>
              </>
            )}
            {state.panel === "irina" && (
              <>
                <p className="intro">
                  {t("A small, gentle moment with Irina.")}
                </p>
                <p>
                  {t(
                    "Ghena can flutter onto her offered hand, then return to this spot. Move or press Escape to leave at any time.",
                  )}
                </p>
                <div className="action-grid">
                  {(
                    [
                      ["scratch", t("Ask for head scratches")],
                      ["kiss", t("A little kiss")],
                      ["hand", t("Perch on hand")],
                    ] as const
                  ).map(([kind, label]) => (
                    <button
                      key={kind}
                      onClick={() => {
                        if (beginVisit(sim, actors.get("Irina"), kind)) {
                          keys.clear();
                          state.set({ panel: null });
                        } else
                          notify(
                            t("Come within a step of Irina and land first."),
                          );
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <p className="note">
                  {t(
                    "Nearby only. Irina offers a steady palm; Ghena approaches on his own wings.",
                  )}
                </p>
              </>
            )}
            {state.panel === "actions" && (
              <>
                <p>{t("Small rituals, for a very small bird.")}</p>
                <div className="action-grid">
                  {[
                    ["preen", t("Preen feathers")],
                    ["scratch", t("Scratch")],
                    ["sleep", t("Sleep")],
                    ["stretch", t("Stretch wings")],
                    ["happy", t("Happy dance")],
                    ["curious", t("Look around")],
                    ["chirp", t("Little chirp")],
                    ["scream", t("Big call")],
                    ["hop", t("Hop")],
                  ].map(([a, n]) => (
                    <button
                      key={a}
                      onClick={() => {
                        action(a);
                        panel(null);
                        notify(n);
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </>
            )}
            {state.panel === "journal" && (
              <>
                <p className="intro">
                  {t("Twelve small wonders. Let curiosity be your compass.")}
                </p>
                <div className="journal-progress">
                  <span
                    style={{ width: `${(sim.discovered.length / 12) * 100}%` }}
                  />
                </div>
                <p className="note">
                  {sim.discovered.length}
                  {t("of 12 moments found")}
                </p>
                <div className="journal-list">
                  {places.map((p, i) => (
                    <article
                      key={p.id}
                      className={sim.discovered.includes(p.id) ? "found" : ""}
                    >
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h3>
                          {sim.discovered.includes(p.id)
                            ? p.name
                            : t("An undiscovered corner")}
                        </h3>
                        <p>
                          {sim.discovered.includes(p.id)
                            ? p.text
                            : t("A little wandering will lead you here.")}
                        </p>
                      </div>
                      <b>{sim.discovered.includes(p.id) ? "✧" : "·"}</b>
                    </article>
                  ))}
                </div>
                <details>
                  <summary>{t("Garden happenings")}</summary>
                  <p className="note">
                    {t(
                      "Preview a quiet story beat. These can also arrive during your day.",
                    )}
                  </p>
                  <div className="row wrap">
                    {Object.keys(eventText).map((e) => (
                      <button
                        key={e}
                        onClick={() => {
                          sim.event = eventText[e];
                          if (e === "rain") state.set({ weather: "Rain" });
                          notify(sim.event);
                        }}
                      >
                        {(ru.events as Record<string, string>)[e] || e}
                      </button>
                    ))}
                  </div>
                </details>
              </>
            )}
            {state.panel === "customize" && (
              <>
                <p className="intro">
                  {t(
                    "Ghena, Huigi, Ksiusha, Niunea, Silvestru, Kesha, Riki, and Irina. Familiar faces in a fictional little garden.",
                  )}
                </p>
                <div className="color-grid">
                  {(Object.keys(state.style) as (keyof BirdStyle)[])
                    .filter((k) => typeof state.style[k] === "string")
                    .map((k) => (
                      <label key={k}>
                        <span>{labels[k] || k}</span>
                        <input
                          type="color"
                          aria-label={`Цвет: ${labels[k] || k}`}
                          value={state.style[k]}
                          onChange={(e) =>
                            state.set({
                              style: { ...state.style, [k]: e.target.value },
                            })
                          }
                        />
                      </label>
                    ))}
                </div>
                {(["crestSize", "tailSize"] as const).map((k) => (
                  <label className="slider" key={k}>
                    {k === "crestSize" ? t("Crest feathers") : t("Tail length")}
                    <input
                      type="range"
                      min=".6"
                      max="1.6"
                      step=".05"
                      value={state.style[k]}
                      onChange={(e) =>
                        state.set({
                          style: { ...state.style, [k]: +e.target.value },
                        })
                      }
                    />
                  </label>
                ))}
                <p className="note">
                  {t(
                    "Changes appear in the garden immediately and are included in your save.",
                  )}
                </p>
                <button
                  className="primary"
                  onClick={() => {
                    save();
                    panel(null);
                  }}
                >
                  {t("Back to the garden →")}
                </button>
              </>
            )}
            {state.panel === "settings" && (
              <>
                <label className="setting">
                  {t("Garden weather")}
                  <select
                    value={state.weather}
                    onChange={(e) =>
                      state.set({ weather: e.target.value as Weather })
                    }
                  >
                    {["Clear", "Cloudy", "Rain", "Wind", "Mist"].map((w) => (
                      <option key={w} value={w}>
                        {weatherRu(w)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="slider">
                  {t("Time of day")}
                  <strong>{time}</strong>
                  <input
                    aria-label={t("Time of day")}
                    type="range"
                    min="0"
                    max="23.9"
                    step=".1"
                    value={sim.time}
                    onChange={(e) => {
                      sim.time = +e.target.value;
                      setTick(tick + 1);
                    }}
                  />
                </label>
                <label className="setting">
                  {t("Graphics quality")}
                  <select
                    value={state.quality}
                    onChange={(e) => state.set({ quality: e.target.value })}
                  >
                    <option value="low">{t("Low — lighter garden")}</option>
                    <option value="medium">{t("Medium")}</option>
                    <option value="high">{t("High — soft shadows")}</option>
                  </select>
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={state.reduced}
                    onChange={(e) => state.set({ reduced: e.target.checked })}
                  />{" "}
                  {t("Reduce decorative motion")}
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={state.human}
                    onChange={(e) => state.set({ human: e.target.checked })}
                  />{" "}
                  {t("A friendly gardener")}
                </label>
                <h3>{t("Garden sounds")}</h3>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={state.muted}
                    onChange={(e) => state.set({ muted: e.target.checked })}
                  />{" "}
                  {t("Mute all sounds")}
                </label>
                {[t("Music"), t("Ambience"), t("Animals"), t("Effects")].map(
                  (v, i) => (
                    <label className="slider" key={v}>
                      {v}
                      <input
                        aria-label={`${v}: громкость`}
                        type="range"
                        min="0"
                        max="1"
                        step=".05"
                        value={state.volumes[i]}
                        onChange={(e) => {
                          const volumes = [...state.volumes];
                          volumes[i] = +e.target.value;
                          state.set({ volumes });
                        }}
                      />
                    </label>
                  ),
                )}
                <p className="note">
                  {t(
                    "Real cockatiel calls by Joseph SARDIN / BigSoundBank (CC0). These are species recordings, not Ghena’s own recorded voice. Music and wind remain original procedural sounds. Audio begins only when you start exploring.",
                  )}
                </p>
              </>
            )}
            {state.panel === "references" && (
              <ReferenceManager notify={notify} />
            )}
          </section>
          {state.panel === "menu" && (
            <div className="menu-caption">
              <span>{t("YOUR AFTERNOON AWAITS")}</span>
              <p>
                {t("A familiar garden.")}
                <br />
                {t("A different point of view.")}
              </p>
            </div>
          )}
        </div>
      )}
      <div className="sr-only" aria-live="polite">
        {state.started
          ? `Время в саду ${time}. Открытий: ${sim.discovered.length}.`
          : ""}
      </div>
    </main>
  );
}
const titles: Record<string, string> = {
  irina: t("A moment with Irina"),
  menu: t("Welcome to Little Wings"),
  pause: t("A moment to rest"),
  journal: t("The little journal"),
  settings: t("Make yourself at home"),
  customize: t("Your little flock"),
  references: t("Local inspirations"),
  controls: t("A gentle beginning"),
  actions: t("Little bird rituals"),
};
const labels: Record<string, string> = {
  body: t("Bird · ivory feathers"),
  face: t("Bird · yellow face"),
  cheek: t("Bird · orange cheeks"),
  wing: t("Bird · wing feathers"),
  crest: t("Bird · crest & tail"),
  grass: t("Garden · meadow"),
  flowers: t("Garden · flowers"),
  cat: t("Huigi · ginger coat"),
  dog: t("Riki · golden coat"),
  outfit: t("Irina · clothes"),
  skin: t("Irina · skin"),
};
const eventText: Record<string, string> = {
  feeding: t("A few fresh seeds have appeared at the breakfast table."),
  visitor: t("The gardener stops to say a gentle hello."),
  butterflies: t("Butterflies are gathering in the chamomile."),
  rain: t("A soft shower is passing through the garden."),
  car: t("A quiet visitor has parked beyond the old gate."),
  hush: t("The garden settles into a peaceful nighttime hush."),
};
createRoot(document.getElementById("root")!).render(<App />);

