export function frameWorld(
  width: number,
  height: number,
  requested: number,
  x: number,
  y: number,
) {
  const zoom = Math.max(requested, width / 3600, height / 1800);
  return {
    zoom,
    x: Math.max(width / (2 * zoom), Math.min(3600 - width / (2 * zoom), x)),
    y: Math.max(
      (height * 0.55) / zoom,
      Math.min(1800 - (height * 0.45) / zoom, y),
    ),
  };
}
