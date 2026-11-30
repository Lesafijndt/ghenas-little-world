import { headTextureFrame, headBlinkPatch, bodyTexture } from "./headOpacity";
import { authoredHeadRotation, type HeadPoseId, type HumanMotionState } from "./humanMotion";
import type { Motion } from "./motion";
import { drawHumanBodyRig, applyHumanTorsoTransform } from "./humanBodyRig";
type Source = HTMLImageElement | HTMLCanvasElement;
export const humanHeadGeometry: Record<string,{collar:[number,number];headHeight:number;width:number;height:number}> = {
 irina:{collar:[445,300],headHeight:280,width:1024,height:1536},
 "irina-kiss":{collar:[445,300],headHeight:280,width:1024,height:1536},
 "irina-walk":{collar:[450,300],headHeight:280,width:1024,height:1536},
 "irina-life-wash":{collar:[350,250],headHeight:170,width:627,height:627},
 "irina-life-read":{collar:[340,170],headHeight:160,width:627,height:627},
 "irina-life-rock":{collar:[480,350],headHeight:180,width:768,height:1024},
 "irina-pet-cat":{collar:[690,435],headHeight:380,width:1280,height:1280},
 "irina-life-phone":{collar:[360,190],headHeight:180,width:768,height:1024},
};
/** Complete original head and tied hair bounds, in each untrimmed body cell. */
export const originalHeadMasks:Record<string,number[][]>={
 irina:[[445,145,125,155],[310,155,61,112],[430,70,140,90]],
 "irina-kiss":[[445,145,125,155],[310,155,61,112],[430,70,140,90]],
 "irina-walk":[[445,145,125,155],[310,155,61,112],[430,70,140,90]],
 "irina-life-wash":[[253,140,32,58],[315,102,62,40]],
 "irina-life-read":[[328,87,82,84],[253,66,39,66],[320,50,85,60]],
 "irina-life-rock":[[453,257,77,95],[529,250,43,75],[450,205,85,50]],
 "irina-pet-cat":[],
 "irina-life-phone":[[329,100,87,91],[405,100,37,70],[325,45,100,55]],
};
/** Follow the bent head's silhouette instead of cutting through the sloping collar. */
export const originalHeadPolygons:Record<string,number[][]>={
 "irina-pet-cat":[[380,0],[870,0],[885,180],[875,290],[860,365],[825,410],[770,438],[730,460],[675,452],[644,431],[620,393],[600,350],[563,331],[528,340],[488,348],[448,369],[414,352],[393,300]],
 "irina-life-wash":[[270,83],[337,73],[370,92],[385,124],[384,164],[374,193],[359,217],[340,234],[320,229],[303,218],[289,200],[277,180],[263,168],[254,147],[255,113]],
};
export function headFrameIndex(pose:HeadPoseId,priority:HumanMotionState['priority']='idle'){
 return ({front:6,'down-left':0,'left-three-quarter':1,'right-three-quarter':2,'down-right':2,'left-profile':4,'right-profile':5,closed:7})[pose];
}
/** Body layers crossfade at different collars; only the dominant layer owns the opaque head. */
export function shouldDrawHumanHead(id:string,opacity:number){
 return (id.startsWith('irina-life-')||id==='irina-pet-cat')?opacity>=.5:opacity>.5;
}
/** Frame2 jaw ends above410; other authored jaws remain entirely untouched. */
export function headVerticalSlices(frame:number){
 return frame===2?[[0,410,30,410],[410,102,440,72]]as const:[[0,512,0,512]]as const;
}
export function mappedHeadY(sourceY:number,frame:number){return frame===2?(sourceY<=410?sourceY+30:440+(sourceY-410)*72/102):sourceY;}
const shortNeckTextures=new WeakMap<HTMLCanvasElement,HTMLCanvasElement>();
/** Precompose at integer texture coordinates so rotated slice edges cannot produce a skin seam. */
export function mappedHeadTexture(texture:HTMLCanvasElement,frame:number){
 if(frame!==2)return texture;const old=shortNeckTextures.get(texture);if(old)return old;
 const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d')!;
 for(const[sy,sh,dy,dh]of headVerticalSlices(frame))x.drawImage(texture,0,sy,384,sh,0,dy,384,dh);
 shortNeckTextures.set(texture,c);return c;
}
export const humanHeadDebug = new Map<string,{id:string;pose:HeadPoseId;blend:number;rect:{x:number;y:number;width:number;height:number};collar:{x:number;y:number}}>();
const cache=new Map<string,{source:Source;body:HTMLCanvasElement}>();
function headlessBody(id:string,source:Source){
 const old=cache.get(id);if(old?.source===source)return old.body;
 const g=humanHeadGeometry[id],c=document.createElement('canvas');const down=Math.min(1,512/source.width);c.width=Math.round(source.width*down);c.height=Math.round(source.height*down);
 const ctx=c.getContext('2d')!;ctx.drawImage(bodyTexture(source),0,0,c.width,c.height);
 const sx=c.width/g.width,sy=c.height/g.height;
 // The upper atlas cell overhangs this cell by a few pixels; it is not part of the washing pose.
 if(id==='irina-life-wash')ctx.clearRect(0,0,c.width,60*sy);
 ctx.globalCompositeOperation='destination-out';ctx.filter='blur(1.2px)';ctx.beginPath();
 // Remove the original whole head and ponytail; preserve the collar, clothing and furniture.
 for(const [cx,cy,rx,ry] of originalHeadMasks[id]){ctx.moveTo((cx+rx)*sx,cy*sy);ctx.ellipse(cx*sx,cy*sy,rx*sx,ry*sy,0,0,Math.PI*2);}
 const outline=originalHeadPolygons[id];if(outline){outline.forEach(([px,py],i)=>ctx[i?'lineTo':'moveTo'](px*sx,py*sy));ctx.closePath();}
 ctx.fill();
 cache.set(id,{source,body:c});return c;
}
export function drawHumanHeadRig(ctx:CanvasRenderingContext2D,id:string,source:Source,atlas:Source|undefined,blinkAtlas:Source|undefined,x:number,y:number,w:number,h:number,pose:Motion,life:HumanMotionState|undefined,mirrored=false){
 const g=humanHeadGeometry[id];if(!g||!atlas||!life)return false;
 const body=headlessBody(id,source);
 const bodyPose={...pose,head:0,gesture:pose.gesture+life.handGesture,feet:pose.feet+life.weightShift*.4};
 ctx.save();
 if(!["irina-life-read","irina-life-rock","irina-life-wash","irina-pet-cat"].includes(id))ctx.translate(life.weightShift*3,0);
 drawHumanBodyRig(ctx,id,body,x,y,w,h,bodyPose,life);
 if(!shouldDrawHumanHead(id,ctx.globalAlpha)){humanHeadDebug.delete(id);ctx.restore();return true;}
 ctx.save();applyHumanTorsoTransform(ctx,id,x,y,w,h,life);
 const sourceScaleX=w/g.width,sourceScaleY=h/g.height;
 const collarX=x+g.collar[0]*sourceScaleX,collarY=y+g.collar[1]*sourceScaleY;
 const scale=g.headHeight/460;
 const headWidth=384*scale*sourceScaleX,headHeight=512*scale*sourceScaleY;

 const draw=(head:HeadPoseId,alpha:number)=>{
  if(alpha<=0)return;const frame=headFrameIndex(head,life.priority);
  ctx.save();ctx.globalAlpha=1;ctx.translate(collarX,collarY);
  if(mirrored)ctx.scale(-1,1); // Keep authored left/right gaze and facial asymmetry in world space.
  ctx.rotate(authoredHeadRotation(life)-life.seatLean*.25);
  const blink=blinkAtlas?life.blinkFactor:0;
  const args=[0,0,384,512,-200*scale*sourceScaleX,-480*scale*sourceScaleY+life.breath*headHeight,headWidth,headHeight] as const;
  // Face remains at original scale; only the lower neck of the contact painting is shortened.
  const slices=headVerticalSlices(frame),unitY=headHeight/512;
  const drawTexture=(texture:HTMLCanvasElement)=>ctx.drawImage(mappedHeadTexture(texture,frame),...args);
  drawTexture(headTextureFrame(atlas,frame));
  if(blinkAtlas&&blink>0&&frame!==7){ctx.save();ctx.globalAlpha=blink;drawTexture(headBlinkPatch(blinkAtlas,frame));ctx.restore();}
  if(import.meta.env.DEV || import.meta.env.VITE_TEST_API === "true") {
   const matrix=ctx.getTransform(),dpr=ctx.canvas.width/(ctx.canvas as HTMLCanvasElement).clientWidth;
   const xx=args[4],yy=args[5]+slices[0][2]*unitY,visibleHeight=headHeight-slices[0][2]*unitY;
   const points=[[xx,yy],[xx+headWidth,yy],[xx,yy+visibleHeight],[xx+headWidth,yy+visibleHeight]].map(([x,y])=>matrix.transformPoint({x,y}));
   const minX=Math.min(...points.map(p=>p.x))/dpr,minY=Math.min(...points.map(p=>p.y))/dpr,maxX=Math.max(...points.map(p=>p.x))/dpr,maxY=Math.max(...points.map(p=>p.y))/dpr;
   const collar=matrix.transformPoint({x:0,y:0});
   humanHeadDebug.clear();
   humanHeadDebug.set(id,{id,pose:life.gazePoseId,blend:1,rect:{x:minX,y:minY,width:maxX-minX,height:maxY-minY},collar:{x:collar.x/dpr,y:collar.y/dpr}});
  }
  ctx.restore();
 };
 draw(life.gazePoseId,1);
 ctx.restore();ctx.restore();
 return true;
}



