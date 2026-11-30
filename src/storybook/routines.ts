import { assignedActivity, activityStations, totoshaRoute } from "./activities";
import type { Point } from "./simulation";
export const walkingEnabled = new Set<string>();
export const seatedIds = new Set([
  "silvestru",
  "ksiusha",
  "kesha",
  "suzi",
  "felix",
  "grey",
]);
const smooth = (x: number) => {
  const q = Math.max(0, Math.min(1, x));
  return q * q * (3 - 2 * q);
};
type CatNode={x:number;y:number;dwell:number;tag:"home"|"work"|"rest"|"path"};
type CatCircuit={x:number;y:number;nodes:CatNode[];legs:number[];duration:number;offset:number;speed:number};
const catCircuits=new Map<string,CatCircuit>();
/** A ground-level circuit around the pond, cottage and gazebo, not a straight line through them. */
export function catGardenCircuit(a:Point){
 const cached=catCircuits.get(a.id);if(cached&&cached.x===a.x&&cached.y===a.y)return cached;
 const hash=[...a.id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,17),seed=(hash%10007)/10007;
 const speed=48+seed*12,ox=((hash>>>4)%5-2)*8,oy=((hash>>>8)%5-2)*5;
 const point=(x:number,y:number,dwell=0,tag:CatNode['tag']='path'):CatNode=>({x:x+ox,y:y+oy,dwell,tag});
 const job=assignedActivity(a,1),restStations=[activityStations.herbs,activityStations.seed,activityStations.water,activityStations.soil];
 const station=activityStations[job as keyof typeof activityStations]||restStations[hash%restStations.length];
 const home:CatNode={x:a.x,y:a.y,dwell:12+seed*4,tag:'home'};
 let nodes:CatNode[]=[home,{x:station.x+((hash%3)-1)*40,y:station.y+((hash>>>3)%3-1)*16,dwell:14,tag:'work'},
  point(1700,1450),point(1900,1560),point(3200,1560,7,'rest'),point(3200,960,7,'rest'),point(2850,880),point(2700,740),
  point(1700,740,6,'rest'),point(1150,760),point(650,780),point(650,1040),point(400,1100,8,'rest'),point(400,1510,6,'rest'),point(1200,1560)];
 if(hash%2)nodes=[home,...nodes.slice(1).reverse()];
 const legs=nodes.map((n,i)=>{const b=nodes[(i+1)%nodes.length];return Math.hypot(b.x-n.x,b.y-n.y)*1.5/speed});
 const duration=nodes.reduce((sum,n,i)=>sum+n.dwell+legs[i],0);
 const circuit={x:a.x,y:a.y,nodes,legs,duration,speed,offset:a.id==='huigi'?0:seed*duration};catCircuits.set(a.id,circuit);return circuit;
}
function gardenCatRoutine(a:Point,t:number,weather:string,hour:number){
 const circuit=catGardenCircuit(a),clock=Math.max(0,Number.isFinite(t)?t:0)+circuit.offset,lap=Math.floor(clock/circuit.duration);
 let local=clock%circuit.duration;
 const friend=({huigi:'silvestru',silvestru:'huigi',ksiusha:'kesha',niunea:'ksiusha',kesha:'suzi',suzi:'felix',felix:'grey',grey:'ksiusha'}as Record<string,string>)[a.id]||'';
 const quiet=weather==='rain'||hour<6||hour>20;
 for(let i=0;i<circuit.nodes.length;i++){
  const from=circuit.nodes[i],to=circuit.nodes[(i+1)%circuit.nodes.length];
  if(local<from.dwell){
   const activity=from.tag==='work'?assignedActivity(a,lap*2+1):'',socialTarget=from.tag==='home'?friend:'';
   return{x:from.x,y:from.y,planted:true,resting:true,funny:a.id==='huigi'&&from.tag==='home'&&local>from.dwell*.25&&local<from.dwell*.8,
    mood:quiet?'quiet':activity||(socialTarget?'social':'rest'),socialTarget,walkBlend:activity?1:0,activity,activityProgress:activity?local/from.dwell:0,airHeight:0};
  }
  local-=from.dwell;
  if(local<circuit.legs[i]){
   const w=smooth(local/circuit.legs[i]);
   return{x:from.x+(to.x-from.x)*w,y:from.y+(to.y-from.y)*w,planted:false,resting:false,funny:false,
    mood:quiet?'quiet':'stroll',socialTarget:'',walkBlend:Math.min(smooth(local/1.1),smooth((circuit.legs[i]-local)/1.1)),activity:'',activityProgress:0,airHeight:0};
  }
  local-=circuit.legs[i];
 }
 return{x:a.x,y:a.y,planted:true,resting:true,funny:false,mood:quiet?'quiet':'rest',socialTarget:'',walkBlend:0,activity:'',activityProgress:0,airHeight:0};
}
export function routine(
  a: Point,
  t: number,
  all: Point[],
  weather = "clear",
  hour = 12,
) {
  const hash = [...a.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 17),
    seed = (hash % 10007) / 10007,
    cycle = a.id === "riki" ? 84 : 60 + seed * 19,
    p = ((t + seed * cycle) % cycle) / cycle,
    cycleIndex = Math.floor((t + seed * cycle) / cycle);
  const funny = a.id === "huigi" && p > 0.86 && p < 0.98;
  if (
    (a.kind === "human" && !walkingEnabled.has(a.id)) ||
    (seatedIds.has(a.id) && !walkingEnabled.has(a.id))
  )
    return {
      x: a.x,
      y: a.y,
      planted: true,
      resting: true,
      funny: false,
      mood: "rest",
      socialTarget: "",
      walkBlend: 0,
      activity: "", activityProgress: 0, airHeight: 0,
    };
  if(a.kind === "cat" && walkingEnabled.has(a.id))return gardenCatRoutine(a,t,weather,hour);
  if (a.kind === "background") {
    const flight = totoshaRoute(t);
    return { ...flight, planted: !flight.flying, resting: !flight.flying, funny: false,
      mood: flight.flying ? "flight" : "look", socialTarget: "", walkBlend: 0,
      activity: "", activityProgress: 0 };
  }

  let target = { x: a.x + 65, y: a.y + 22 },
    socialTarget = "";
  const friendId = (
    {
      huigi: "silvestru",
      niunea: "ksiusha",
      silvestru: "huigi",
      ksiusha: "kesha",
      kesha: "suzi",
      suzi: "felix",
      felix: "grey",
      grey: "ksiusha",
      riki: "irina",
    } as Record<string, string>
  )[a.id];
  if (friendId) {
    const b = all.find((b) => b.id === friendId)!;
    target = { x: b.x + (a.id === "riki" ? -95 : -55), y: b.y + 25 };
    socialTarget = b.id;
  } else if (a.id === "hen1") target = { x: 700, y: 920 };
  else if (a.id === "hen2") target = { x: 660, y: 950 };
  else if (a.id === "cucosane") target = { x: 850, y: 1040 };
  else if (a.kind === "hedgehog") target = { x: a.x + 130, y: a.y - 45 };
  const activity = assignedActivity(a, cycleIndex);
  if (activity) {
    const station = activityStations[activity];
    target = a.kind === "cat" && activity !== "pizza"
      ? {x:station.x + ((hash % 3) - 1) * 68, y:station.y + ((Math.floor(hash / 3) % 3) - 1) * 25}
      : station;
    socialTarget = "";
  }
  const travel =
    p < 0.22
      ? 0
      : p < 0.43
        ? smooth((p - 0.22) / 0.21)
        : p < 0.57
          ? 1
          : p < 0.82
            ? 1 - smooth((p - 0.57) / 0.25)
            : 0;
  const walkBlend =
    activity && p > .22 && p < .82
      ? smooth((p - .22) / .035) * (1 - smooth((p - .785) / .035))
      : p > 0.22 && p < 0.43
      ? smooth((p - 0.22) / 0.035) * (1 - smooth((p - 0.395) / 0.035))
      : p > 0.57 && p < 0.82
        ? smooth((p - 0.57) / 0.035) * (1 - smooth((p - 0.785) / 0.035))
        : 0;
  const moving = (p > 0.22 && p < 0.43) || (p > 0.57 && p < 0.82),
    meeting = p >= 0.43 && p <= 0.57;
  const mood =
    weather === "rain" || hour < 6 || hour > 20
      ? "quiet"
      : moving
        ? "stroll"
        : meeting
          ? activity ? activity : socialTarget
            ? "social"
            : a.kind === "hen" || a.kind === "rooster"
              ? "feed"
              : a.kind === "human"
                ? "flowers"
                : "snuffle"
          : "rest";
  return {
    x: a.x + (target.x - a.x) * travel,
    y: a.y + (target.y - a.y) * travel,
    planted: !moving,
    resting: !moving,
    funny,
    mood,
    socialTarget: meeting ? socialTarget : "",
    walkBlend,
    activity, activityProgress: meeting ? (p - .43) / .14 : 0, airHeight: 0,
  };
}

