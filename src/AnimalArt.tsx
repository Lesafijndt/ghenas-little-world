import { useMemo } from 'react';
import * as T from 'three';
import { blade, combine, loft, material, tube, type V3 } from './art';
import { random } from './landscape';

export function Form({rings,color,position=[0,0,0],rotation=[0,0,0],surface='fur',map}:{rings:[number,number,number,number,number][];color:string;position?:V3;rotation?:V3;surface?:'fur'|'linen'|'feather';map?:T.Texture}){
  const g=useMemo(()=>loft(rings,28),[rings]),m=useMemo(()=>{const m=material(surface,color).clone();if(map)m.map=map;return m;},[color,surface,map]);
  return <mesh geometry={g} material={m} position={position} rotation={rotation} castShadow receiveShadow/>;
}
export function Limb({points,radii,color}:{points:V3[];radii:number[];color:string}){
  const g=useMemo(()=>tube(points,radii,18,10),[points,radii]);return <mesh geometry={g} material={material('fur',color)} castShadow receiveShadow/>;
}
export function Eye({position,color='#ada976',cat=false}:{position:V3;color?:string;cat?:boolean}){
  return <group position={position}>
    <mesh scale={[0.048,0.038,0.018]}><sphereGeometry args={[1,18,12]}/><meshStandardMaterial color="#2f2b23" roughness={0.4}/></mesh>
    <mesh position={[0,0,0.009]} scale={[0.038,0.031,0.016]}><sphereGeometry args={[1,18,12]}/><meshPhysicalMaterial color={color} roughness={0.1} clearcoat={1}/></mesh>
    <mesh position={[0,0,0.024]} scale={[cat?0.009:0.019,0.027,0.006]}><sphereGeometry args={[1,14,8]}/><meshStandardMaterial color="#101718" roughness={0.2}/></mesh>
    <mesh position={[-0.01,0.012,0.03]} scale={[0.008,0.007,0.004]}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#f5f0dc"/></mesh>
  </group>;
}
export function Ear({side,color}:{side:number;color:string}){
  const g=useMemo(()=>{
    const geo=new T.BufferGeometry();const p=[-0.115,0,0,0.1,0,0,side*0.025,0.255,-0.035,-0.115,0,0,side*0.025,0.255,-0.035,0,0,-0.13,0,0,-0.13,side*0.025,0.255,-0.035,0.1,0,0];geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0.5,1,0,0,0.5,1,1,0,0,0,0.5,1,1,0],2));geo.computeVertexNormals();return geo;
  },[side]);
  return <group position={[side*0.17,0.17,-0.035]} rotation={[0,side*0.2,side*-0.13]}>
    <mesh geometry={g} material={material('fur',color)} castShadow/>
    <mesh position={[0,0.026,0.003]} scale={[0.65,0.72,1]} geometry={g}><meshStandardMaterial color="#bb9689" roughness={0.95}/></mesh>
  </group>;
}
export function FurFringe({color,kind='ruff'}:{color:string;kind?:'ruff'|'ear'|'tail'}){
  const g=useMemo(()=>combine(Array.from({length:kind==='ruff'?80:45},(_,i)=>{
    const length=kind==='ear'?0.2+random(i)*0.14:0.12+random(i)*0.12;
    const b=blade(length,0.025+random(i+4)*0.025,0.025,5);b.rotateZ(Math.PI+(random(i)-0.5)*0.6);
    if(kind==='ruff'){const a=random(i*4)*Math.PI*2;b.rotateY(a);b.translate(Math.cos(a)*(0.19+random(i)*0.06),(random(i*3)-0.5)*0.26,Math.sin(a)*0.2);}
    else {b.rotateY(random(i)*6.28);b.translate((random(i*4)-0.5)*0.21,(random(i*8)-0.5)*0.5,(random(i*6)-0.5)*0.18);}
    return b;
  })),[kind]);
  const m=useMemo(()=>{const m=material('fur',color).clone();m.side=T.DoubleSide;return m;},[color]);
  return <mesh geometry={g} material={m} castShadow/>;
}
const coats=new Map<string,T.CanvasTexture>();
export function coatTexture(index:number,color:string,head=false){
  const key=`${index}:${color}:${head}`;if(coats.has(key))return coats.get(key)!;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
  if(index===0||index===2){ctx.strokeStyle=index===0?'#8e5a2d':'#302b26';ctx.lineWidth=7;for(let j=0;j<14;j++){ctx.beginPath();const y=j*43;ctx.moveTo(0,y);ctx.bezierCurveTo(140,y+35,190,y-28,280,y+9);ctx.bezierCurveTo(380,y+35,410,y-18,512,y+5);ctx.stroke();}}
  if(index===1||index===5){for(let j=0;j<12;j++){ctx.fillStyle=index===1&&j%3===0?'#37382e':'#bb803f';ctx.beginPath();const x=random(j*3)*512,y=random(j*5+2)*512;for(let n=0;n<13;n++){const a=n/12*Math.PI*2,r=35+random(j*19+n)*40;ctx.lineTo(x+Math.sin(a)*r,y+Math.cos(a)*r);}ctx.closePath();ctx.fill();}}
  if(index===3){ctx.fillStyle='#efe9d9';ctx.beginPath();ctx.moveTo(180,512);ctx.bezierCurveTo(220,400,300,330,345,512);ctx.fill();}
  // Fine coat fibers follow the longitudinal form; no photographic identity pixels.
  for(let i=0;i<12000;i++){const x=random(i)*512,y=random(i*7)*512;ctx.strokeStyle=i%2?'rgba(255,244,220,0.065)':'rgba(35,28,20,0.06)';ctx.lineWidth=0.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random(i*4)*2,y+3+random(i*5)*5);ctx.stroke();}
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;coats.set(key,texture);return texture;
}
export const catBody:[number,number,number,number,number][]=[[0,-0.59,0,0.01,0.01],[0,-0.48,0,0.21,0.27],[0,-0.25,-0.015,0.28,0.29],[0,0.03,-0.015,0.25,0.26],[0,0.29,0.005,0.27,0.29],[0,0.47,0.04,0.19,0.23],[0,0.54,0.02,0.06,0.12]];
export const catHead:[number,number,number,number,number][]=[[0,-0.2,0.015,0.04,0.07],[0,-0.14,0.045,0.13,0.17],[0,-0.04,0.025,0.215,0.2],[0,0.055,0,0.225,0.18],[0,0.15,-0.02,0.18,0.15],[0,0.205,-0.025,0.09,0.075],[0,0.22,-0.02,0.002,0.002]];
export const muzzle:[number,number,number,number,number][]=[[0,-0.16,0.17,0.02,0.02],[0,-0.12,0.19,0.11,0.075],[0,-0.065,0.2,0.12,0.075],[0,-0.035,0.19,0.065,0.045],[0,-0.025,0.18,0.005,0.005]];
