/** Authored atlas order is explicit: never infer identities from image content. */
export const revisedCats=['suzi','suzi-walk','grey','grey-walk'];
export const rollingCats=['huigi','silvestru','ksiusha','niunea','kesha','suzi','felix','grey'];
export const rollingFrames=['side','back','other'];
export const rollNames=rollingCats.flatMap(id=>rollingFrames.map(frame=>`${id}-roll-${frame}`));
/** A neighbouring atlas cell can leave a detached tuft at the edge; crop the main animal. */
export function mainCatBounds(data:Uint8ClampedArray,width:number,height:number){
 const seen=new Uint8Array(width*height),queue=new Int32Array(width*height);
 let best:{count:number;minX:number;minY:number;maxX:number;maxY:number}|undefined;
 for(let start=0;start<seen.length;start++){
  if(seen[start]||data[start*4+3]<=220)continue;
  let head=0,tail=1;queue[0]=start;seen[start]=1;
  const b={count:0,minX:width,minY:height,maxX:0,maxY:0};
  while(head<tail){const p=queue[head++],x=p%width,y=Math.floor(p/width);b.count++;b.minX=Math.min(b.minX,x);b.maxX=Math.max(b.maxX,x);b.minY=Math.min(b.minY,y);b.maxY=Math.max(b.maxY,y);
   for(const n of [x>0?p-1:-1,x<width-1?p+1:-1,y>0?p-width:-1,y<height-1?p+width:-1])if(n>=0&&!seen[n]&&data[n*4+3]>220){seen[n]=1;queue[tail++]=n;}
  }
  if(!best||b.count>best.count)best=b;
 }
 return best;
}
/** Priorities make fallback art safe regardless of request completion order. */
export function storeCatSprite<T>(images:Map<string,T>,owners:Map<string,number>,id:string,value:T,priority:number){
 if((owners.get(id)||0)>priority)return false;
 images.set(id,value);owners.set(id,priority);return true;
}
export function rollingPoseBlend(roll:number){
 // Different silhouettes are animation frames, not translucent overlapping cats.
 const index=Math.round(Math.max(0,Math.min(2,roll/2.73*2)));
 return {weight:roll>.22?1:0,first:rollingFrames[index],second:rollingFrames[index],blend:0};
}
