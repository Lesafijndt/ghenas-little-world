export type NameRect = { x: number; y: number; width: number; height: number };
export function placeNameLabel(
  point: NameRect,
  occupied: NameRect[],
  minY: number,
  maxY: number,
) {
  for (let i = 0; i < 24; i++) {
    const shift = Math.ceil(i / 2) * (i % 2 ? -1 : 1) * (point.height + 5);
    const r = { ...point, y: Math.max(minY, Math.min(maxY, point.y + shift)) };
    if (
      !occupied.some(
        (o) =>
          Math.abs(r.x - o.x) < (r.width + o.width) / 2 + 4 &&
          Math.abs(r.y - o.y) < Math.max(r.height, o.height) + 4,
      )
    )
      return r;
  }
  return point;
}
