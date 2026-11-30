export type Motion = {
  head: number;
  tail: number;
  feet: number;
  breath: number;
  blink: boolean;
  gesture: number;
};
export function motionPose(
  id: string,
  t: number,
  speed = 0,
  reaction = 0,
  reduced = false,
): Motion {
  if (reduced)
    return { head: 0, tail: 0, feet: 0, breath: 0, blink: false, gesture: 0 };
  const seed = [...id].reduce((n, c) => n + c.charCodeAt(0), 0),
    p = t + seed * 0.17;
  const hen = id.startsWith("hen"),
    dog = id.startsWith("riki"),
    bird = ["ghena", "rest", "totosha"].includes(id),
    human = id.startsWith("irina");
  const peck = hen ? Math.pow(Math.max(0, Math.sin(p * 2.3)), 6) * 0.17 : 0;
  const crow =
    id === "cucosane"
      ? Math.pow(Math.max(0, Math.sin(p * 0.8)), 12) * -0.12
      : 0;
  const snuffle = id === "hedgehog" ? Math.sin(p * 7) * 0.045 : 0;
  return {
    head: human
      ? Math.sin(p * 0.7) * 0.005
      : peck +
        crow +
        snuffle +
        Math.sin(p * 0.8) * 0.028 +
        (reaction ? Math.sin(p * 2) * 0.055 - 0.035 : 0),
    tail:
      Math.sin(p * (dog ? 7 : bird ? 2.2 : 1.4)) *
      (dog ? (reaction ? 0.2 : 0.11) : bird ? 0.025 : 0.045),
    feet: speed > 4 ? Math.sin(p * 11) * Math.min(1, speed / 50) : 0,
    breath: Math.sin(p * 2) * 0.0015,
    blink: p % 5.6 < 0.12,
    gesture: human ? Math.sin(p * 0.8) * 0.018 + reaction * 0.02 : 0,
  };
}
export function windPose(t: number, weather: string, reduced = false) {
  return reduced
    ? { sway: 0, gust: 0 }
    : {
        sway: Math.sin(t * 0.65) * 0.55 + Math.sin(t * 0.23 + 1) * 0.45,
        gust:
          (weather === "wind" ? 1 : 0.35) *
          (Math.sin(t * 0.43) + Math.sin(t * 0.13 + 2)) *
          0.5,
      };
}
export function butterflyPose(i: number, t: number, reduced = false) {
  const p = reduced ? 0 : t;
  return {
    x:
      870 + i * 180 + Math.sin(p * 0.65 + i) * 55 + Math.sin(p * 0.21 + i) * 12,
    y: 1030 + Math.sin(i * 4) * 270 + Math.cos(p * 0.9 + i) * 24,
    wing: reduced ? 0.7 : 0.2 + Math.abs(Math.sin(p * 12 + i)) * 0.8,
    angle: Math.sin(p * 0.8 + i) * 0.17,
  };
}
export function visitLayout(w: number, h: number) {
  const mobile = w < 600,
    width = mobile ? 170 : 500,
    height = mobile ? 320 : 300,
    x = mobile ? 12 : 24,
    y = mobile ? Math.max(195, h * 0.245) : (h - height) / 2 - 18,
    face = mobile ? 146 : 268;
  return {
    mobile,
    x,
    y,
    width,
    height,
    face: {
      x: x + 12 + (mobile ? 0 : 4),
      y: y + 12 + (mobile ? 0 : 4),
      width: face,
      height: face,
    },
    bird: {
      x: mobile ? x + 120 : x + 415,
      y: mobile ? y + 302 : y + 252,
      height: mobile ? 52 : 100,
    },
    text: { x: mobile ? x + 14 : x + 398, y: mobile ? y + 175 : y + 56 },
  };
}
export function wrapCaption(
  text: string,
  width: number,
  measure: (s: string) => number,
  maxLines = 2,
) {
  const words = text.split(/\s+/),
    lines: string[] = [];
  let current = "";
  while (words.length) {
    const word = words.shift()!,
      next = current ? current + " " + word : word;
    if (measure(next) <= width) {
      current = next;
      continue;
    }
    if (lines.length === maxLines - 1) {
      let rest = [current, word, ...words].filter(Boolean).join(" ");
      while (rest.length && measure(rest + "…") > width)
        rest = rest.slice(0, -1);
      lines.push(rest.trimEnd() + "…");
      return lines;
    }
    if (current) lines.push(current);
    current = word;
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}
