import { t, ru, nameRu, weatherRu, safeError } from "./ru";
export type Reference = {
  id: string;
  name: string;
  data: string;
  palette: string[];
  tags: string[];
};
// Shared across panel lifetimes: clearing invalidates even an unmounted import loop.
let generation = 0;
export const beginReferenceBatch = () => generation;
export const isReferenceBatchCurrent = (batch: number) => batch === generation;
const database = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("little-wings-local", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("references", { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
export async function references() {
  const db = await database();
  return new Promise<Reference[]>((resolve, reject) => {
    const t = db.transaction("references", "readonly"),
      r = t.objectStore("references").getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    t.oncomplete = () => db.close();
  });
}
export async function removeReference(id?: string) {
  if (!id) generation++;
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const t = db.transaction("references", "readwrite");
    id
      ? t.objectStore("references").delete(id)
      : t.objectStore("references").clear();
    t.oncomplete = () => {
      db.close();
      resolve();
    };
    t.onerror = () => reject(t.error);
  });
}
export async function importReference(
  file: File,
  batch = generation,
): Promise<Reference | null> {
  if (!isReferenceBatchCurrent(batch)) return null;
  if (!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) return null;
  if (file.size > 35 * 1024 * 1024)
    throw Error(t("Choose images smaller than 35 MB."));
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw Error(
      `${file.name}: браузер не смог прочитать изображение. Попробуйте JPEG или PNG вместо HEIC.`,
    );
  }
  if (!isReferenceBatchCurrent(batch)) {
    bitmap.close();
    return null;
  }
  const c = document.createElement("canvas"),
    scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  c.width = Math.max(1, Math.round(bitmap.width * scale));
  c.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  const pixels = ctx.getImageData(0, 0, c.width, c.height).data,
    buckets = new Map<string, number>();
  for (let i = 0; i < pixels.length; i += 64) {
    const hex =
      "#" +
      [pixels[i], pixels[i + 1], pixels[i + 2]]
        .map((v) =>
          (Math.round(v / 32) * 32 > 255 ? 255 : Math.round(v / 32) * 32)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    buckets.set(hex, (buckets.get(hex) || 0) + 1);
  }
  const ref: Reference = {
    id: crypto.randomUUID(),
    name: file.name.replace(/\.[^.]+$/, ""),
    data: c.toDataURL("image/jpeg", 0.8),
    palette: [...buckets.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([v]) => v),
    tags: [],
  };
  const db = await database();
  if (!isReferenceBatchCurrent(batch)) {
    db.close();
    return null;
  }
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction("references", "readwrite");
    t.objectStore("references").put(ref);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
  db.close();
  return ref;
}
