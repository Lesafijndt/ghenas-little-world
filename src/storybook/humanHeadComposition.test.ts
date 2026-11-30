import {describe,it,expect,vi}from'vitest';
vi.mock('./headOpacity',()=>({headTextureFrame:vi.fn((source:any)=>source),headBlinkPatch:vi.fn((source:any)=>source),bodyTexture:(source:any)=>source}));
import{headTextureFrame}from'./headOpacity';
vi.mock('./humanBodyRig',()=>({drawHumanBodyRig:()=>true,applyHumanTorsoTransform:()=>{}}));
import{drawHumanHeadRig,headFrameIndex,mappedHeadTexture}from'./humanHeadRig';
import{initialHumanMotion}from'./humanMotion';
describe('opaque single-angle head composition',()=>{
 it('never exposes the background through a partial blink or draws a second head angle',()=>{
  const empty=()=>{};const mask={drawImage:empty,clearRect:empty,beginPath:empty,moveTo:empty,lineTo:empty,closePath:empty,ellipse:empty,fill:empty};
  vi.stubGlobal('document',{createElement:()=>({width:0,height:0,getContext:()=>mask})});
  try{for(const angle of ['left-profile','down-right']as const)for(const blink of [0,.2,.5,.7,1]){
   vi.mocked(headTextureFrame).mockClear();
   const source={width:1024,height:1536},open={width:1536,height:1024},closed={width:1536,height:1024},calls:any[]=[],stack:number[]=[];
   const c:any={globalAlpha:1,canvas:{width:1440,clientWidth:1440},save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},translate:empty,scale:empty,rotate:empty,getTransform:()=>({transformPoint:({x,y}:any)=>({x,y})}),drawImage(image:any,...args:any[]){calls.push({image,args,alpha:this.globalAlpha})}};
   const life=initialHumanMotion();life.gazePoseId=angle;life.previousPoseId='right-profile';life.blinkFactor=blink;
   expect(drawHumanHeadRig(c,'irina',source as any,open as any,closed as any,0,0,280,420,{head:0,tail:0,feet:0,breath:0,blink:false,gesture:0},life)).toBe(true);
   expect(calls[0].image).toBe(mappedHeadTexture(open as any,headFrameIndex(angle)));expect(calls[0].alpha).toBe(1);
   const alpha=calls[0].alpha+(1-calls[0].alpha)*(calls[1]?.alpha||0);expect(alpha).toBe(1);
   for(const call of calls){const frame=headFrameIndex(angle);expect(call.args.slice(0,2)).toEqual([0,0]);expect(vi.mocked(headTextureFrame).mock.calls.every(c=>c[1]===frame)).toBe(true)}
   expect(calls).toHaveLength(blink>0?2:1);
   if(blink>0)expect(calls[1].args).toEqual(calls[0].args);
  }}finally{vi.unstubAllGlobals()}
 });
});


describe('dominant posture head is fully opaque',()=>{
 it('draws exactly one head through standing-to-seated and return transitions, including blinking',()=>{
  const empty=()=>{},mask={drawImage:empty,clearRect:empty,beginPath:empty,moveTo:empty,lineTo:empty,closePath:empty,ellipse:empty,fill:empty};
  vi.stubGlobal('document',{createElement:()=>({width:0,height:0,getContext:()=>mask})});
  try{for(const weight of[0,.1,.49,.5,.51,.9,1,.9,.5,.1,0])for(const blink of[0,.3,.6,1]){
   const calls:any[]=[],stack:number[]=[];
   const c:any={globalAlpha:1,canvas:{width:1440,clientWidth:1440},save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},translate:empty,scale:empty,rotate:empty,getTransform:()=>({transformPoint:({x,y}:any)=>({x,y})}),drawImage(image:any,...args:any[]){calls.push({image,args,alpha:this.globalAlpha})}};
   const open={width:1536,height:1024},closed={width:1536,height:1024},life=initialHumanMotion();life.blinkFactor=blink;
   const pose={head:0,tail:0,feet:0,breath:0,blink:false,gesture:0};
   c.globalAlpha=1-weight;drawHumanHeadRig(c,'irina-walk',{width:1024,height:1536}as any,open as any,closed as any,0,0,280,420,pose,life);
   c.globalAlpha=weight;drawHumanHeadRig(c,'irina-life-read',{width:627,height:627}as any,open as any,closed as any,0,0,301,301,pose,life);
   expect(calls).toHaveLength(blink>0?2:1);expect(calls[0].alpha).toBe(1);expect(calls[0].image).toBe(open);
  }}finally{vi.unstubAllGlobals()}
 });
});
