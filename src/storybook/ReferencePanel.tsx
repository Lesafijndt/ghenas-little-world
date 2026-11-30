import { useState, useRef, useEffect } from "react";
import { t, ru, safeError } from "../ru";
import { useGame } from "../store";
import type { BirdStyle } from "../simulation";
import {
  references,
  importReference,
  removeReference,
  beginReferenceBatch,
  isReferenceBatchCurrent,
  type Reference,
} from "../references";
import { playRecording, forgetRecording, playLocalAudio } from "../audio";
export function ReferenceManager({ notify }: { notify: (s: string) => void }) {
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
          {["flowers"].map((v) => (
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
