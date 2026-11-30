import type { HumanMotionState } from "./humanMotion";
import type { Motion } from "./motion";
import { drawRig } from "./rig";
type Source=HTMLImageElement|HTMLCanvasElement;
type Shape={ellipse:[number,number,number,number]}|{polygon:number[][]};
type Hand={shape:Shape;pivot:[number,number];gain:number};
export type HumanBodyGeometry={width:number;height:number;pivot:[number,number];torso:Shape;hands:Hand[]};
const standing:HumanBodyGeometry={width:1024,height:1536,pivot:[445,930],torso:{ellipse:[445,630,280,340]},hands:[{shape:{ellipse:[830,490,145,75]},pivot:[745,515],gain:1}]};
export const humanBodyGeometry:Record<string,HumanBodyGeometry>={
 irina:standing,"irina-kiss":standing,
 "irina-pet-cat":{width:1280,height:1280,pivot:[600,940],torso:{polygon:[[595,435],[720,430],[850,600],[900,820],[810,1000],[450,990],[330,820],[290,620],[450,470]]},hands:[{shape:{polygon:[[910,865],[990,870],[1100,890],[1185,935],[1190,975],[1080,980],[975,958],[910,940]]},pivot:[940,920],gain:1.3}]},
 "irina-walk":{...standing,hands:[{shape:{ellipse:[250,815,70,170]},pivot:[250,710],gain:1},{shape:{ellipse:[660,815,70,170]},pivot:[660,710],gain:-.65}]},
 "irina-life-read":{width:627,height:627,pivot:[320,400],torso:{ellipse:[320,270,190,150]},hands:[{shape:{ellipse:[330,280,125,75]},pivot:[330,340],gain:.65}]},
 "irina-life-wash":{width:627,height:627,pivot:[320,470],torso:{polygon:[[170,240],[300,200],[440,250],[470,390],[440,470],[230,470],[160,350]]},hands:[{shape:{polygon:[[235,395],[270,390],[303,455],[345,520],[365,550],[350,568],[300,560],[275,510],[240,450]]},pivot:[250,410],gain:1}]},
 "irina-life-rock":{width:768,height:1024,pivot:[500,700],torso:{polygon:[[360,310],[535,310],[610,475],[615,610],[570,700],[425,690],[360,600],[345,485]]},hands:[{shape:{ellipse:[475,560,95,50]},pivot:[475,610],gain:.7}]},
 "irina-life-phone":{width:768,height:1024,pivot:[380,445],torso:{ellipse:[390,300,165,135]},hands:[{shape:{ellipse:[400,310,95,65]},pivot:[380,345],gain:.8}]},
};
export function pointInBodyShape(shape:Shape,x:number,y:number){
 if('ellipse'in shape){const[cx,cy,rx,ry]=shape.ellipse;return((x-cx)/rx)**2+((y-cy)/ry)**2<=1}
 let inside=false;for(let i=0,j=shape.polygon.length-1;i<shape.polygon.length;j=i++){const a=shape.polygon[i],b=shape.polygon[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside;
}
function path(c:CanvasRenderingContext2D,shape:Shape,sx:number,sy:number,inset=1){
 c.beginPath();if('ellipse'in shape){const[x,y,rx,ry]=shape.ellipse;c.ellipse(x*sx,y*sy,rx*sx*inset,ry*sy*inset,0,0,Math.PI*2)}else{const cx=shape.polygon.reduce((n,p)=>n+p[0],0)/shape.polygon.length,cy=shape.polygon.reduce((n,p)=>n+p[1],0)/shape.polygon.length;shape.polygon.forEach(([x,y],i)=>{const xx=(cx+(x-cx)*inset)*sx,yy=(cy+(y-cy)*inset)*sy;if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy)});c.closePath()}
}
function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
type BodyRig={source:Source;base:HTMLCanvasElement;torso:HTMLCanvasElement;hands:{canvas:HTMLCanvasElement;geometry:Hand}[];last?:{x:number;y:number;w:number;h:number;pose:Motion;life:HumanMotionState}};
const cache=new Map<string,BodyRig>();
function build(id:string,source:Source){
 const old=cache.get(id);if(old?.source===source)return old;
 const g=humanBodyGeometry[id],base=canvas(source.width,source.height),b=base.getContext('2d')!,sx=source.width/g.width,sy=source.height/g.height;
 b.drawImage(source,0,0);
 const cut=(shape:Shape)=>{const c=canvas(source.width,source.height),p=c.getContext('2d')!;p.drawImage(source,0,0);p.globalCompositeOperation='destination-in';path(p,shape,sx,sy);p.fill();return c};
 const torso=cut(g.torso),tc=torso.getContext('2d')!;
 b.globalCompositeOperation='destination-out';path(b,g.torso,sx,sy,.92);b.fill();
 const hands=g.hands.map(h=>{for(const target of[b,tc]){target.globalCompositeOperation='destination-out';path(target,h.shape,sx,sy,.92);target.fill()}return{canvas:cut(h.shape),geometry:h}});
 const rig:BodyRig={source,base,torso,hands};cache.set(id,rig);return rig;
}
export function applyHumanTorsoTransform(c:CanvasRenderingContext2D,id:string,x:number,y:number,w:number,h:number,life:HumanMotionState){
 const g=humanBodyGeometry[id];if(!g)return;const px=x+g.pivot[0]*w/g.width,py=y+g.pivot[1]*h/g.height;
 c.translate(px,py);c.rotate(life.seatLean);c.scale(1+life.breath*.35,1+life.breath);c.translate(-px,-py);
}
export function drawHumanBodyRig(c:CanvasRenderingContext2D,id:string,source:Source,x:number,y:number,w:number,h:number,pose:Motion,life:HumanMotionState,record=true){
 const g=humanBodyGeometry[id];if(!g)return false;
 const rig=build(id,source);if(record)rig.last={x,y,w,h,pose:{...pose},life:{...life}};
 drawRig(c,id,rig.base,x,y,w,h,{...pose,head:0,gesture:0});
 c.save();applyHumanTorsoTransform(c,id,x,y,w,h,life);c.drawImage(rig.torso,x,y,w,h);
 for(const part of rig.hands){const px=x+part.geometry.pivot[0]*w/g.width,py=y+part.geometry.pivot[1]*h/g.height;c.save();c.translate(px,py);c.rotate(pose.gesture*part.geometry.gain);c.drawImage(part.canvas,x-px,y-py,w,h);c.restore()}
 c.restore();return true;
}
/** Explicit development-only inspection; no per-frame PNG serialization. */
export function inspectHumanBody(id:string){
 const r=cache.get(id);if(!r?.last)return null;const c=canvas(r.source.width,r.source.height),p=c.getContext('2d')!,g=humanBodyGeometry[id];
 drawHumanBodyRig(p,id,r.source,0,0,c.width,c.height,r.last.pose,r.last.life,false);
 return{id,base:r.base.toDataURL(),composite:c.toDataURL(),pivot:g.pivot,life:r.last.life};
}

