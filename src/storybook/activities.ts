import type { Point } from "./simulation";
export type CozyActivity = "" | "pizza" | "water" | "seed" | "herbs" | "soil" | "bath";
export const activityStations = {
 pizza: { x: 1080, y: 1190 }, water: { x: 1570, y: 1350 }, seed: { x: 1430, y: 1400 },
 herbs: { x: 1680, y: 1290 }, soil: { x: 1530, y: 1380 }, bath: { x: 2650, y: 1320 },
};
export function assignedActivity(a: Point, cycleIndex: number): CozyActivity {
 if (cycleIndex % 2 === 0) return "";
 if (a.id === "huigi") return "pizza";
 if (a.id === "riki") return "bath";
 // Cats rest, play and roll naturally; watering cans and drawn plant beds were rejected.
 return "";
}
export function activityMotion(activity: string, progress: number, time: number, reduced = false) {
 const active = progress > 0 && progress < 1;
 const envelope = active ? Math.min(1, progress * 8, (1-progress)*8) : 0;
 return { strength:envelope, knead:!reduced && activity === "pizza" ? Math.sin(time*6)*envelope : 0,
  pour:activity === "water" ? envelope : 0, splash:!reduced && activity === "bath" ? (Math.sin(time*10)*.5+.5)*envelope : 0,
  seed:activity === "seed" ? envelope : 0, shake:!reduced && activity === "bath" && progress>.72 ? Math.sin(time*24)*Math.min(1,(progress-.72)*15)*envelope : 0 };
}
export function totoshaRoute(time: number) {
 const perches = [{x:1690,y:800},{x:2010,y:770},{x:2290,y:850},{x:1840,y:920}];
 const t=Math.max(0,time), index=Math.floor(t/24), q=t%24, p=Math.max(0,Math.min(1,(q-13)/8)), eased=p*p*(3-2*p);
 const from=perches[index%perches.length],to=perches[(index+1)%perches.length];
 return {x:from.x+(to.x-from.x)*eased,y:from.y+(to.y-from.y)*eased,airHeight:Math.sin(p*Math.PI)**2*125, flying:p>0&&p<1};
}
