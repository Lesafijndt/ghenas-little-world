/** Rendering-only alpha cleanup for generated cutouts. RGB and opaque facial pixels remain unchanged. */
export function normalizeHeadOpacity(data:Uint8ClampedArray){
 for(let i=3;i<data.length;i+=4){const a=data[i];if(a<=200)data[i]=0;else if(a<245){const q=(a-200)/45;data[i]=Math.round(245*q*q*(3-2*q));}}
}
type Source=HTMLImageElement|HTMLCanvasElement;
const frames=new WeakMap<Source,Map<number,HTMLCanvasElement>>();
export function headTextureFrame(source:Source,index:number){
 let cached=frames.get(source);if(!cached){cached=new Map();frames.set(source,cached)}
 const old=cached.get(index);if(old)return old;
 const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d')!;
 x.drawImage(source,(index%4)*384,Math.floor(index/4)*512,384,512,0,0,384,512);
 const pixels=x.getImageData(0,0,384,512);normalizeHeadOpacity(pixels.data);x.putImageData(pixels,0,0);cached.set(index,c);return c;
}


/** Body masters have a near-opaque matte (observed alpha216–248), distinct from printed cloth/bow253. */
export function normalizeBodyOpacity(data:Uint8ClampedArray){
 for(let i=3;i<data.length;i+=4){const a=data[i];if(a<=248)data[i]=0;else if(a<252){const q=(a-248)/4;data[i]=Math.round(252*q*q*(3-2*q));}}
}
const bodyTextures=new WeakMap<Source,HTMLCanvasElement>();
export function bodyTexture(source:Source){
 const old=bodyTextures.get(source);if(old)return old;
 const c=document.createElement('canvas');c.width=source.width;c.height=source.height;const x=c.getContext('2d')!;
 x.drawImage(source,0,0);const pixels=x.getImageData(0,0,c.width,c.height);normalizeBodyOpacity(pixels.data);x.putImageData(pixels,0,0);bodyTextures.set(source,c);return c;
}

/** Registered eye-only patches. Coordinates measured on the approved 384x512 authored tiles. */
export const eyelidPatches:ReadonlyArray<ReadonlyArray<readonly[number,number,number,number,number,number]>>=[
 [[157,280,31,14,155,284],[267,294,28,14,267,295]],
 [[184,244,31,17,178,254],[290,259,28,16,282,268]],
 // The contact blink is authored from its own smiling open head, already registered.
 [[236,244,36,21,236,244],[322,261,29,20,322,261]],
 [[183,284,32,15,151,291],[296,298,28,15,264,309]],
 [[101,232,28,15,101,238],[51,233,12,11,52,237]],
 [[232,220,31,16,218,233],[326,207,26,14,313,214]],
 [[175,232,31,17,146,258],[280,246,28,16,252,270]],[],
];
export function eyelidPixels(closed:Uint8ClampedArray,index:number){
 const out=new Uint8ClampedArray(384*512*4);
 for(const[cx,cy,rx,ry,sx,sy]of eyelidPatches[index]||[]){
  for(let y=Math.max(0,cy-ry);y<=Math.min(511,cy+ry);y++)for(let x=Math.max(0,cx-rx);x<=Math.min(383,cx+rx);x++){
   const q=Math.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2);if(q>=1)continue;
   const a=Math.max(0,Math.min(1,(1-q)/.22)),fade=a*a*(3-2*a),sourceX=x-cx+sx,sourceY=y-cy+sy;
   const from=(sourceY*384+sourceX)*4,to=(y*384+x)*4;
   out[to]=closed[from];out[to+1]=closed[from+1];out[to+2]=closed[from+2];out[to+3]=Math.round(closed[from+3]*fade);
  }
 }
 return out;
}
const blinkPatches=new WeakMap<Source,Map<number,HTMLCanvasElement>>();
export function headBlinkPatch(closed:Source,index:number){
 let cache=blinkPatches.get(closed);if(!cache){cache=new Map();blinkPatches.set(closed,cache)}const old=cache.get(index);if(old)return old;
 const frame=headTextureFrame(closed,index),src=frame.getContext('2d')!.getImageData(0,0,384,512);
 const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d')!,pixels=x.createImageData(384,512);pixels.data.set(eyelidPixels(src.data,index));x.putImageData(pixels,0,0);cache.set(index,c);return c;
}
