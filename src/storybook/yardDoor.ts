/** A door inset into the existing wall, aligned to the original garden crop. */
export const yardDoor={id:'yard-door',name:'Калитка во двор',x:2658,y:680};
export const yardDoorProp={...yardDoor,kind:'door',text:'Небольшая калитка рядом с большими воротами.'};
export const yardWallCrop={x:1240,y:208,width:164,height:176,sourceWidth:1774,sourceHeight:887};
export const yardWallPatch={x:1240/1774*3600,y:208/887*1800,width:164/1774*3600,height:176/887*1800};
export function doorAction(open:boolean){return open?'Закрыть калитку':'Открыть калитку'}
export function advanceDoorPose(current:number,target:boolean,dt:number,reduced=false){
 if(reduced)return target?1:0;const step=Math.max(0,Math.min(.1,dt))*1.65;
 return target?Math.min(1,current+step):Math.max(0,current-step);
}
/** Original-crop pixel coordinates: doorway plus only a three-pixel stone reveal. */
export const yardWallDoor={left:49,right:94,top:36,shoulder:58.5,bottom:142,archTop:39,threshold:139,targetThreshold:125};
export const wallDoorVerticalScale=(yardWallDoor.targetThreshold-yardWallDoor.archTop)/(yardWallDoor.threshold-yardWallDoor.archTop);
export const wallDoorY=(sourceY:number)=>yardWallDoor.archTop+(sourceY-yardWallDoor.archTop)*wallDoorVerticalScale;
/** Same arched silhouette for both paintings; every surrounding wall/flower pixel stays transparent. */
export function wallPatchAlpha(x:number,y:number){
 const px=x*yardWallCrop.width,py=y*yardWallCrop.height,g=yardWallDoor,cx=(g.left+g.right)/2,rx=(g.right-g.left)/2,ry=g.shoulder-g.top;
 let distance=Math.min(px-g.left,g.right-px,g.bottom-py);
 if(py<g.shoulder){const radius=Math.sqrt(((px-cx)/rx)**2+((py-g.shoulder)/ry)**2);distance=Math.min(distance,(1-radius)*Math.min(rx,ry));}
 const q=Math.max(0,Math.min(1,distance/.6));return q*q*(3-2*q);
}

type Source=HTMLImageElement|HTMLCanvasElement;
const textures=new WeakMap<Source,HTMLCanvasElement>();
export function featherWallPatch(source:Source){
 const old=textures.get(source);if(old)return old;
 const c=document.createElement('canvas');c.width=yardWallCrop.width*2;c.height=yardWallCrop.height*2;
 const ctx=c.getContext('2d')!;ctx.drawImage(source,0,0,c.width,c.height);
 const pixels=ctx.getImageData(0,0,c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)pixels.data[(y*c.width+x)*4+3]*=wallPatchAlpha(x/(c.width-1),y/(c.height-1));
 ctx.putImageData(pixels,0,0);textures.set(source,c);return c;
}
