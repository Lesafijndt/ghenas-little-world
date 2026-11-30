import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';
import { blade, combine, leafMaterial, material, tube, type V3 } from './art';
import { groundHeight, planted, pathWear, random, noise } from './landscape';
import { sim, useGame } from './store';

function windMaterial(m: T.MeshStandardMaterial, strength: number) {
  const wind={value:0}, speed={value:1};
  m.onBeforeCompile=s=>{s.uniforms.windTime=wind;s.uniforms.windSpeed=speed;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float windTime; uniform float windSpeed;').replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    float phase=instanceMatrix[3].x*0.6+instanceMatrix[3].z*0.8;
    transformed.x+=sin(windTime*windSpeed+phase+position.y)*pow(max(position.y,0.0),2.0)*${strength.toFixed(3)};
    #endif
  `);};return {m,wind,speed};
}
export function BroadleafTree({x,z,size=1,seed=1,distant=false}:{x:number;z:number;size?:number;seed?:number;distant?:boolean}) {
  const quality=useGame(s=>s.quality), leaves=useRef<T.InstancedMesh>(null);
  const data=useMemo(()=>{
    const branches:T.BufferGeometry[]=[],tips:V3[]=[];
    branches.push(tube([[0,0,0],[0.12,1.7,0.04],[-0.15,3.1,0.08],[0.1,4.8,0]],[0.44,0.32,0.23,0.07],22,11));
    for(let i=0;i<9;i++){
      const a=i*2.399+seed,r=2.2+random(i+seed)*1.2,h=3.4+random(i*3+seed)*1.8;
      const tip:V3=[Math.sin(a)*r,h,Math.cos(a)*r];
      branches.push(tube([[0,1.8+i*0.19,0],[Math.sin(a)*r*0.4,3+i*0.12,Math.cos(a)*r*0.4],tip],[0.18-i*0.009,0.095,0.018],16,7));
      for(let j=0;j<5;j++){
        const b=a+(j-2)*0.45, end:V3=[tip[0]+Math.sin(b)*1.05,h+0.35+random(j+i)*0.65,tip[2]+Math.cos(b)*1.05];
        branches.push(tube([[tip[0]*0.7,h-0.4,tip[2]*0.7],[tip[0],h,tip[2]],end],[0.05,0.024,0.004],8,5));tips.push(end);
      }
    }
    for(let j=0;j<7;j++){const a=j*0.9;branches.push(tube([[Math.sin(a)*0.9,0.03,Math.cos(a)*0.9],[Math.sin(a)*0.35,0.15,Math.cos(a)*0.35],[0,0.65,0]],[0.035,0.13,0.17],8,7));}
    return {branches:combine(branches),tips};
  },[seed]);
  const count=distant?(quality==='low'?200:360):quality==='low'?700:quality==='medium'?1400:2100;
  const wind=useMemo(()=>windMaterial(leafMaterial(),0.14),[]);
  useEffect(()=>{
    const o=new T.Object3D(), c=new T.Color();
    for(let i=0;i<count;i++){
      const tip=data.tips[i%data.tips.length],r=Math.cbrt(random(i*3+seed))*1.3,a=random(i+17)*Math.PI*2;
      o.position.set(tip[0]+Math.cos(a)*r,tip[1]+(random(i*7)-0.5)*1.65,tip[2]+Math.sin(a)*r);
      o.rotation.set(random(i*4)*2.6,random(i*6)*6.28,random(i*11)*3.14);
      const s=0.44+random(i*9)*0.42;o.scale.set(s,s*1.4,s);o.updateMatrix();leaves.current?.setMatrixAt(i,o.matrix);
      c.setHSL(0.22+random(i)*0.045,0.28+random(i+3)*0.15,0.57+random(i+4)*0.23);leaves.current?.setColorAt(i,c);
    }
    if(leaves.current){leaves.current.instanceMatrix.needsUpdate=true;leaves.current.instanceColor!.needsUpdate=true;leaves.current.computeBoundingSphere();}
  },[data,count,seed]);
  useFrame(()=>{wind.wind.value=sim.elapsed;wind.speed.value=useGame.getState().reduced?0:useGame.getState().weather==='Wind'?2.2:0.8;});
  return <group position={[x,groundHeight(x,z),z]} scale={size}>
    <mesh geometry={data.branches} material={material('bark','#766852')} castShadow receiveShadow />
    <instancedMesh ref={leaves} args={[undefined,wind.m,count]} castShadow receiveShadow><planeGeometry args={[1,1]} /></instancedMesh>
  </group>;
}
export function Meadow() {
  const quality=useGame(s=>s.quality),flowerColor=useGame(s=>s.style.flowers);
  const grass=useRef<T.InstancedMesh>(null),flowers=useRef<T.InstancedMesh>(null),heads=useRef<T.InstancedMesh>(null),centers=useRef<T.InstancedMesh>(null);
  const count=quality==='low'?3600:quality==='medium'?7800:14000, flowerCount=quality==='low'?130:330;
  const tuft=useMemo(()=>combine(Array.from({length:6},(_,i)=>{const g=blade(0.10+random(i)*0.13,0.004+random(i+1)*0.004,0.055+random(i+5)*0.075,5);g.rotateY(i*2.4);g.translate(Math.sin(i)*0.035,0,Math.cos(i)*0.035);return g;})),[]);
  const flower=useMemo(()=>combine(Array.from({length:9},(_,i)=>{const g=blade(0.09,0.043,-0.015,4);g.rotateX(-Math.PI/2-0.14);g.rotateY(i*Math.PI*2/9);return g;})),[]);
  const stem=useMemo(()=>{const parts=[tube([[0,0,0],[0.02,0.3,0],[0,0.55,0]],[0.009,0.006,0.002],7,4)];for(let i=0;i<3;i++){const g=blade(0.18,0.055,0.1,4);g.rotateZ(i%2?0.8:-0.8);g.rotateY(i*2);g.translate(0,0.08+i*0.08,0);parts.push(g);}return combine(parts);},[]);
  const wind=useMemo(()=>windMaterial(new T.MeshStandardMaterial({color:'#ffffff',side:T.DoubleSide,roughness:0.98}),0.13),[]);
  useEffect(()=>{
    const o=new T.Object3D(), c=new T.Color();let placed=0;
    for(let i=0;placed<count&&i<count*8;i++){
      const x=random(i*2.1)*66-33,z=random(i*3.2+14)*62-31;
      if(!planted(x,z)||pathWear(x,z)>0.38+random(i*11)*0.4||x< -24)continue;
      const patch=noise(x*0.24,z*0.24), h=0.42+random(i*13)*0.5+(patch>0.66?0.65:0);
      if(patch<0.4&&random(i*17)>0.35)continue;
      o.position.set(x,groundHeight(x,z),z);o.rotation.set(0,random(i*4)*6.28,0);o.scale.set(h,h,h);o.updateMatrix();grass.current?.setMatrixAt(placed,o.matrix);
      c.setHSL(0.18+random(i*5)*0.055,0.32+random(i)*0.18,0.18+random(i*7)*0.14);grass.current?.setColorAt(placed,c);placed++;
    }
    for(let i=0;i<flowerCount;i++){
      const patches=[[-6,10,3.3],[8,-7,1.7],[-13,4,2.2],[5,14,3],[16,-4,2.8],[-10,-8,2.4]],p=patches[i%patches.length],a=random(i*8)*6.28,r=Math.sqrt(random(i*9))*p[2],x=p[0]+Math.cos(a)*r,z=p[1]+Math.sin(a)*r,h=0.7+random(i*4)*0.7;
      o.position.set(x,groundHeight(x,z),z);o.scale.set(h,h,h);o.rotation.set(0,random(i)*6,0);o.updateMatrix();flowers.current?.setMatrixAt(i,o.matrix);
      o.position.y+=0.55*h;o.rotation.set(random(i)*0.25,random(i*5)*6,random(i*7)*0.2);o.updateMatrix();heads.current?.setMatrixAt(i,o.matrix);heads.current?.setColorAt(i,new T.Color(i%5===0?flowerColor:'#fcf2df'));
      o.scale.set(0.032*h,0.02*h,0.032*h);o.updateMatrix();centers.current?.setMatrixAt(i,o.matrix);
    }
    for(const ref of [grass,flowers,heads,centers])if(ref.current){ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;ref.current.computeBoundingSphere();}
  },[count,flowerCount,flowerColor]);
  useFrame(()=>{wind.wind.value=sim.elapsed;wind.speed.value=useGame.getState().reduced?0:useGame.getState().weather==='Wind'?2:0.7;});
  return <>
    <instancedMesh ref={grass} args={[tuft,wind.m,count]} receiveShadow />
    <instancedMesh ref={flowers} args={[stem,undefined,flowerCount]}><meshStandardMaterial color="#5b7040" side={T.DoubleSide} roughness={1}/></instancedMesh>
    <instancedMesh ref={heads} args={[flower,undefined,flowerCount]}><meshStandardMaterial side={T.DoubleSide} roughness={0.9}/></instancedMesh>
    <instancedMesh ref={centers} args={[undefined,undefined,flowerCount]}><sphereGeometry args={[1,7,5]}/><meshStandardMaterial color="#d4a94b"/></instancedMesh>
  </>;
}
export function Cornfield() {
  const quality=useGame(s=>s.quality), ref=useRef<T.InstancedMesh>(null);
  const geometry=useMemo(()=>{
    const parts:T.BufferGeometry[]=[tube([[0,0,0],[0.02,1,0],[0.07,2,0]],[0.026,0.018,0.005],8,5)];
    for(let i=0;i<8;i++){const g=blade(1.1-i*0.045,0.22,0.75,9);g.rotateX(0.95+i*0.025);g.rotateY(i*2.4);g.translate(0,0.3+i*0.19,0);parts.push(g);}
    for(let i=0;i<6;i++){const a=i*2.4;parts.push(tube([[0.07,1.8,0],[Math.sin(a)*0.12,2.08,Math.cos(a)*0.12],[Math.sin(a)*0.2,2.18,Math.cos(a)*0.2]],[0.01,0.006,0.002],4,3));}
    return combine(parts);
  },[]);
  const count=quality==='low'?380:850;
  useEffect(()=>{const o=new T.Object3D(),c=new T.Color();for(let i=0;i<count;i++){
    const local=i<60,x=local?-14+(i%6)*0.44:-25-Math.floor((i-60)/38)*0.78,z=local?9+Math.floor(i/6)*0.55:-24+((i-60)%38)*1.32;
    o.position.set(x+random(i)*0.18,groundHeight(x,z),z+random(i*7)*0.15);o.rotation.y=random(i*3)*6.28;const s=0.75+random(i*2)*0.35;o.scale.setScalar(s);o.updateMatrix();ref.current?.setMatrixAt(i,o.matrix);c.setHSL(i%9===0?0.14:0.23,0.45+random(i)*0.18,0.10+random(i*8)*0.08);ref.current?.setColorAt(i,c);
  }if(ref.current){ref.current.instanceMatrix.needsUpdate=true;ref.current.instanceColor!.needsUpdate=true;ref.current.computeBoundingSphere();}},[count]);
  return <instancedMesh ref={ref} args={[geometry,undefined,count]} receiveShadow castShadow><meshStandardMaterial roughness={0.95} side={T.DoubleSide}/></instancedMesh>;
}
export function Hedgerow(){
  const ref=useRef<T.InstancedMesh>(null),quality=useGame(s=>s.quality),count=quality==='low'?1200:3800;
  const mat=useMemo(()=>leafMaterial(),[]);
  useEffect(()=>{const o=new T.Object3D(),c=new T.Color();for(let i=0;i<count;i++){
    const x=random(i)*190-95,z=-50+random(i*6)*5,h=1.4+noise(x*0.2,z*0.1)*2.5;
    o.position.set(x,random(i*3)*h,z);o.rotation.set(random(i*9),random(i*7)*6,random(i*5));o.scale.set(1.2,1.4,1);o.updateMatrix();ref.current?.setMatrixAt(i,o.matrix);c.setHSL(0.22,0.3,0.37+random(i*2)*0.2);ref.current?.setColorAt(i,c);
  }if(ref.current){ref.current.instanceMatrix.needsUpdate=true;ref.current.instanceColor!.needsUpdate=true;ref.current.computeBoundingSphere();}},[count]);
  return <instancedMesh ref={ref} args={[undefined,mat,count]}><planeGeometry args={[1.2,1.2]}/></instancedMesh>;
}
