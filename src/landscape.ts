// Authored garden, not a surveyed reconstruction. Shared by rendering and landing.
export const cottage = { x: 9, z: -13 };
export const fract = (x: number) => x - Math.floor(x);
export const random = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function noise(x: number, z: number) {
  const a = Math.floor(x), b = Math.floor(z), u = smooth(0, 1, fract(x)), v = smooth(0, 1, fract(z));
  const h = (i: number, j: number) => random(i + j * 157);
  return (h(a, b) * (1 - u) + h(a + 1, b) * u) * (1 - v) + (h(a, b + 1) * (1 - u) + h(a + 1, b + 1) * u) * v;
}
export const trackCenter = (z: number) => -20 + Math.sin(z * 0.055) * 1.05;
export function pathWear(x: number, z: number) {
  const roadside = Math.abs(Math.abs(x - trackCenter(z)) - 0.82);
  const road = 1 - smooth(0.23, 0.7, roadside + (noise(x * 3, z * 3) - 0.5) * 0.17);
  const footX = z < -4 ? Math.min(9, (-z - 4) * 1.3) : Math.sin(z * 0.2) * 0.3;
  const foot = (1 - smooth(0.42, 1.5, Math.abs(x - footX))) * (1 - smooth(18, 24, Math.abs(z)));
  const entrance = (1 - smooth(0.6, 1.5, Math.abs(z - (7 + Math.sin(x * 0.2) * 0.7)))) * (1 - smooth(1, 3, x)) * smooth(-24, -21, x);
  return Math.max(road, foot, entrance);
}
export function groundHeight(x: number, z: number) {
  // Keep the central interaction route level; edges rise gently into rough meadow.
  const outskirts = smooth(4, 13, Math.hypot(x, z - 4));
  const variation = 0.14 + noise(x * 0.13, z * 0.13) * 0.25 + noise(x * 0.5, z * 0.5) * 0.055;
  const flattenHouse = 1 - (1 - smooth(4, 6, Math.abs(x - cottage.x))) * (1 - smooth(3, 5, Math.abs(z - cottage.z)));
  return outskirts * variation * (1 - pathWear(x, z) * 0.85) * flattenHouse;
}
export function planted(x: number, z: number) {
  return !(Math.abs(x - cottage.x) < 4.9 && Math.abs(z - cottage.z) < 4.2) &&
    !(x > 11 && x < 17 && z > 10 && z < 15) &&
    Math.hypot(x - 7, z - 5) > 1.95 && Math.hypot(x + 5, z - 1) > 1.4;
}
