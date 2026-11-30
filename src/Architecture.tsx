import { dimensions, benchScale, tableScale, bowlScale } from "./dimensions";
import { useMemo } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { blade, combine, material, tube, type Surface, type V3 } from './art';
import { photoMaterial } from './Terrain';
import { cottage, groundHeight, random } from './landscape';

const materials=new Map<string,T.MeshStandardMaterial>();
function architecturalMaterial(kind:string,color:string) {
  const key=kind+color;
  if(!materials.has(key))materials.set(key,['plaster','wood','roof'].includes(kind)?photoMaterial(kind,color):material(kind as Surface,color));
  const m=materials.get(key)!;
  if(kind==='roof')m.side=T.DoubleSide;
  if(kind==='plaster')m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,diffuse,0.35);');};
  return m;
}
export function Timber({p=[0,0,0],s=[1,1,1],c='#c2a578',kind='wood',rotation=[0,0,0],radius=0.018}:{p?:V3;s?:V3;c?:string;kind?:string;rotation?:V3;radius?:number}) {
  const g=useMemo(()=>{const g=new RoundedBoxGeometry(...s,1,Math.min(radius,...s.map(x=>x*0.2)));const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(s[0],s[2])*0.6,uv.getY(i)*s[1]*0.6);return g;},[...s,radius]);
  return <mesh geometry={g} position={p} rotation={rotation} material={architecturalMaterial(kind,c)} castShadow receiveShadow/>;
}
function Roof({width=9.1,depth=7.3,height=2.05}:{width?:number;depth?:number;height?:number}){
  const g=useMemo(()=>{
    const geo=new T.BufferGeometry(),w=width/2,d=depth/2;
    const p=[-w,0,d,0,height,d,0,height,-d,-w,0,d,0,height,-d,-w,0,-d, 0,height,d,w,0,d,w,0,-d,0,height,d,w,0,-d,0,height,-d];
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,2,3,0,0,2,3,0,3,0,0,2,0,2,3,0,0,2,3,0,3],2));geo.computeVertexNormals();return geo;
  },[width,depth,height]);
  return <mesh geometry={g} material={architecturalMaterial('roof','#b8aaa1')} castShadow receiveShadow/>;
}
function Window({x,z=3.08}:{x:number;z?:number}) {
  return <group position={[x,2.25,z]}>
    <Timber s={[1.7,1.9,0.16]} c="#dacbbb" kind="plaster"/>
    <Timber p={[0,0,0.1]} s={[1.45,1.65,0.09]} c="#2c3735"/>
    <mesh position={[0,0,0.17]}><planeGeometry args={[1.33,1.53]}/><meshPhysicalMaterial color="#698184" roughness={0.16} metalness={0.28} clearcoat={1}/></mesh>
    {[-1,1].map(i=><group key={i}>
      <Timber p={[i*0.71,0,0.2]} s={[0.065,1.68,0.08]} c="#ebe4ce"/>
      <Timber p={[0,i*0.79,0.2]} s={[1.48,0.07,0.08]} c="#ebe4ce"/>
      <group position={[i*1.07,0,0.04]} rotation={[0,i*0.08,0]}>
        <Timber s={[0.57,1.79,0.1]} c="#778273"/>
        {Array.from({length:10},(_,j)=><Timber key={j} p={[0,-0.73+j*0.16,0.065]} s={[0.49,0.095,0.065]} rotation={[0.24,0,0]} c="#89927d"/>)}
      </group>
    </group>)}
    <Timber p={[0,0,0.22]} s={[0.065,1.6,0.075]} c="#e7dfc5"/>
    <Timber p={[0,0,0.22]} s={[1.45,0.065,0.075]} c="#e7dfc5"/>
    <Timber p={[0,-0.99,0.18]} s={[1.95,0.16,0.52]} kind="stone" c="#dfd1b8"/>
    <mesh position={[0,-0.08,0.19]}><planeGeometry args={[1.32,1.4]}/><meshStandardMaterial color="#eee2cc" transparent opacity={0.15}/></mesh>
  </group>;
}
export function DetailedCottage(){
  return <group position={[cottage.x,0,cottage.z]} scale={[1,dimensions.architecture.cottageYScale,1]}>
    <Timber p={[0,2.03,0]} s={[8,4.06,6]} kind="plaster" c="#f0d3bb" radius={0.055}/>
    <Timber p={[0,0.31,0]} s={[8.12,0.62,6.12]} kind="stone" c="#a9a498"/>
    <group position={[0,4.04,0]}><Roof/>
      {[-1,1].map(i=><group key={i}>
        <Timber p={[i*2.24,0.98,3.68]} s={[4.95,0.16,0.17]} rotation={[0,0,-i*0.422]} c="#756953"/>
        <Timber p={[i*4.5,-0.05,0]} s={[0.15,0.2,7.5]} c="#6e7068"/>
      </group>)}
      <Timber p={[0,2.08,0]} s={[0.22,0.16,7.52]} c="#887766" kind="roof"/>
    </group>
    {[-1,1].map(i=><mesh key={i} position={[0,4.03,i*3]}><bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array([-4,0,0,4,0,0,0,1.83,0]),3]}/></bufferGeometry><meshStandardMaterial color="#d8b299" side={T.DoubleSide}/></mesh>)}
    <Timber p={[2.6,5,-0.9]} s={[0.66,2.25,0.7]} kind="brick" c="#b59b85"/>
    <Timber p={[2.6,6.17,-0.9]} s={[0.86,0.16,0.9]} kind="stone" c="#837d70"/>
    <Timber p={[-0.35,1.42,3.09]} s={[1.65,2.84,0.19]} kind="plaster" c="#f0ddbd"/>
    <Timber p={[-0.35,1.4,3.21]} s={[1.36,2.64,0.11]} c="#67776c"/>
    {[-0.77,0.07].map(x=><Timber key={x} p={[x,0.92,3.28]} s={[0.38,1.18,0.04]} c="#798271"/>)}
    <mesh position={[-0.35,2.2,3.28]}><planeGeometry args={[0.9,0.7]}/><meshPhysicalMaterial color="#647b7c" metalness={0.3} roughness={0.15}/></mesh>
    <Timber p={[-0.35,2.2,3.3]} s={[0.04,0.74,0.04]} c="#d2c9ae"/>
    <mesh position={[0.12,1.22,3.33]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.055,0.012,6,16]}/><meshStandardMaterial color="#ac8856" metalness={0.7} roughness={0.38}/></mesh>
    <Window x={-2.7}/><Window x={2.3}/>
    <Timber p={[0,0.15,3.8]} s={[8.3,0.3,1.55]} kind="stone" c="#d0c6b3"/>
    <Timber p={[-0.35,0.07,4.75]} s={[2.7,0.14,0.55]} kind="stone" c="#c4baa7"/>
    <Timber p={[4.08,2.01,2.8]} s={[0.1,3.98,0.13]} c="#69706b"/>
    {[-3.2,-1.9,1.7,3.5].map((x,i)=><Geranium key={x} position={[x,0.3,3.85]} scale={i%2?0.48:0.60} pink={i%2===0}/>)}
    <Timber p={[4.8,0.45,2.5]} s={[0.95,0.9,0.8]} c="#657b65"/>
    <Timber p={[4.8,0.94,2.5]} s={[1.02,0.12,0.9]} c="#546b58"/>
    <Timber p={[4.8,1.02,2.54]} s={[0.46,0.06,0.12]} c="#3b5143"/>
  </group>;
}
export function Geranium({position,scale=1,pink=false}:{position:V3;scale?:number;pink?:boolean}){
  const pot=useMemo(()=>new T.LatheGeometry([[0,0],[0.22,0],[0.29,0.05],[0.37,0.48],[0.39,0.49],[0.39,0.56],[0.34,0.56],[0.32,0.48],[0.25,0.12],[0,0.12]].map(p=>new T.Vector2(...p as [number,number])),24),[]);
  const leaves=useMemo(()=>combine(Array.from({length:20},(_,i)=>{const g=blade(0.32,0.24,0.08,6);g.rotateX(0.7+random(i));g.rotateY(i*2.4);g.translate(Math.sin(i)*0.16,0.48+random(i*3)*0.22,Math.cos(i)*0.16);return g;})),[]);
  const flowers=useMemo(()=>{const parts:T.BufferGeometry[]=[];for(let i=0;i<7;i++){const x=Math.sin(i*2.4)*0.27,z=Math.cos(i*2.4)*0.27,h=0.82+random(i)*0.2;for(let j=0;j<6;j++){const g=blade(0.105,0.105,-0.03,5);g.rotateX(-Math.PI/2);g.rotateY(j*1.047);g.translate(x,h,z);parts.push(g);}}return combine(parts);},[]);
  return <group position={position} scale={scale}>
    <mesh geometry={pot} material={material('terracotta','#b46e54')} castShadow receiveShadow/>
    <mesh position={[0,0.49,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.33,20]}/><meshStandardMaterial color="#3c3024"/></mesh>
    <mesh geometry={leaves} castShadow><meshStandardMaterial color="#476246" side={T.DoubleSide} roughness={0.9}/></mesh>
    <mesh geometry={flowers} castShadow><meshStandardMaterial color={pink?'#c86685':'#a73142'} side={T.DoubleSide} roughness={0.8}/></mesh>
  </group>;
}
function Gate({position,rotation=0,width=4.5,open=false}:{position:V3;rotation?:number;width?:number;open?:boolean}){
  const iron=useMemo(()=>{
    const span=open?width/2:width;
    const g:T.BufferGeometry[]=[];
    for(let i=0;i<18;i++){
      const x=-span/2+i*span/17,top=1.88+0.35*Math.sin(i/17*Math.PI);
      g.push(tube([[x,0.24,0],[x,top,0]],[0.018,0.018],1,6));
      const a=new T.ConeGeometry(0.045,0.16,4);a.translate(x,top+0.08,0);g.push(a);
      for(const sign of [-1,1]){const pts:V3[]=Array.from({length:22},(_,j)=>{const angle=j/21*Math.PI*2.1,r=0.14*(1-j/26);return [x+sign*(0.13+Math.cos(angle)*r),1.52+Math.sin(angle)*r,0];});g.push(tube(pts,[0.012,0.012],20,4));}
      if(i%2===0)g.push(tube([[x,0.35,0],[x-0.13,0.74,0],[x,1.11,0],[x+0.13,0.74,0],[x,0.35,0]],[0.012,0.012],16,4));
    }
    for(const y of [0.22,1.23])g.push(tube([[-span/2,y,0],[span/2,y,0]],[0.026,0.026],1,6));
    g.push(tube(Array.from({length:18},(_,i)=>[-span/2+i*span/17,1.9+0.35*Math.sin(i/17*Math.PI),0] as V3),[0.035,0.035],24,7));
    return combine(g);
  },[width,open]);
  return <group position={position} rotation={[0,rotation,0]} scale={[1,dimensions.architecture.gateYScale,1]}>
    {open?[-1,1].map(side=><group key={side} position={[side*width/2,0,0]} rotation={[0,side*1.15,0]}><mesh position={[-side*width/4,0,0]} geometry={iron} castShadow receiveShadow><meshStandardMaterial color="#303b36" roughness={0.53} metalness={0.7}/></mesh></group>):<mesh geometry={iron} castShadow receiveShadow><meshStandardMaterial color="#303b36" roughness={0.53} metalness={0.7}/></mesh>}
    {[-1,1].map(i=><group key={i} position={[i*(width/2+0.29),0,0]}>
      <Timber p={[0,1.16,0]} s={[0.58,2.32,0.65]} kind="brick" c="#b88975"/>
      <Timber p={[0,2.34,0]} s={[0.73,0.12,0.8]} kind="terracotta" c="#ab715c"/>
      <mesh position={[0,2.52,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[0.54,0.27,4]}/><meshStandardMaterial color="#996652"/></mesh>
    </group>)}
  </group>;
}
export function GardenBoundary(){
  return <>
    {/* Photo vocabulary: field track outside a pale masonry boundary, ornamental iron inside brick pillars. */}
    {[-8.5,17.4].map((z,i)=><group key={z} position={[-16,groundHeight(-16,z),z]}>
      <Timber p={[0,0.73,0]} s={[0.42,1.46,i===0?26:9.5]} kind="stone" c="#dad2ba"/>
      <Timber p={[0,1.51,0]} s={[0.55,0.12,i===0?26.2:9.7]} kind="terracotta" c="#b17f68"/>
    </group>)}
    {[-21,-16,-11,-6,-1,14,19].map(z=><group key={z} position={[-16,groundHeight(-16,z),z]}><Timber p={[0,0.92,0]} s={[0.6,1.84,0.64]} kind="stone" c="#d4c9b4"/><Timber p={[0,1.87,0]} s={[0.77,0.15,0.8]} kind="terracotta" c="#a46b55"/></group>)}
    <Gate position={[-16,groundHeight(-16,7),7]} rotation={Math.PI/2} width={7.2} open/>
    <Gate position={[0,0,22]} width={4.3}/>
    {[-1,1].map(i=><group key={i}><Timber p={[i*12.7,0.62,22]} s={[19.2,1.24,0.45]} kind="stone" c="#c9c1a9"/><Timber p={[i*12.7,1.3,22]} s={[19.3,0.13,0.57]} kind="terracotta" c="#ac765e"/></group>)}
  </>;
}
export function GardenFurniture(){
  const bowl=useMemo(()=>new T.LatheGeometry([[0,0],[1.45,0],[1.62,0.18],[1.63,0.3],[1.51,0.35],[1.39,0.2],[0,0.12]].map(p=>new T.Vector2(...p as [number,number])),48),[]);
  return <>
    <group position={[9,groundHeight(9,-6),-6]} scale={benchScale}>
      {Array.from({length:5},(_,i)=><Timber key={i} p={[0,0.94,-0.45+i*0.22]} s={[3.15,0.1,0.18]} c="#b2a383"/>)}
      {Array.from({length:3},(_,i)=><Timber key={i} p={[0,1.22+i*0.22,-0.5-i*0.04]} s={[3.15,0.16,0.09]} c="#b2a383"/>)}
      {[-1,1].map(i=><group key={i}><Timber p={[i*1.24,0.46,-0.28]} s={[0.1,0.92,0.1]} c="#434943"/><Timber p={[i*1.24,0.46,0.32]} s={[0.1,0.92,0.1]} c="#434943"/><Timber p={[i*1.24,1.16,0]} s={[0.09,0.08,0.95]} c="#6c705d"/></group>)}
    </group>
    <group position={[-5,groundHeight(-5,1),1]} scale={tableScale}>
      {[-1,1].flatMap(x=>[-1,1].map(z=><Timber key={`${x}${z}`} p={[x*0.6,0.53,z*0.6]} s={[0.11,1.06,0.11]} c="#9c896d"/>))}
      {Array.from({length:6},(_,i)=><Timber key={i} p={[-0.7+i*0.28,1.12,0]} s={[0.25,0.13,1.7]} c="#c4b593"/>)}
      <mesh position={[0,1.24,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.16,0.019,8,32]}/><meshStandardMaterial color="#c9b895" roughness={0.7}/></mesh>
      <mesh position={[0,1.22,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.15,32]}/><meshStandardMaterial color="#9b8964"/></mesh>
      {Array.from({length:28},(_,i)=><mesh key={i} position={[Math.sin(i*2.4)*Math.sqrt(i/28)*0.12,1.255,Math.cos(i*2.4)*Math.sqrt(i/28)*0.12]} rotation={[0,i,0]} scale={[0.008,0.005,0.017]}><sphereGeometry args={[1,6,4]}/><meshStandardMaterial color={i%3?'#574d36':'#b29a6c'}/></mesh>)}
    </group>
    <group position={[7,groundHeight(7,5),5]} scale={bowlScale}><mesh geometry={bowl} material={material('stone','#bbb6a5')} castShadow receiveShadow/><mesh position={[0,0.235,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[1.44,64]}/><meshPhysicalMaterial color="#547f83" roughness={0.12} metalness={0.28} clearcoat={1}/></mesh></group>
    <group position={[14,0,12]}><Timber p={[0,1,0]} s={[4,2,3]} c="#ab9273"/><group position={[0,2,0]}><Roof width={4.5} depth={3.5} height={1.2}/></group><Timber p={[0,0.65,1.52]} s={[0.8,1.3,0.05]} c="#322f26"/>
      <Timber p={[0,0.13,2.1]} s={[0.8,0.13,1.1]} rotation={[0.2,0,0]} c="#a99977"/>
      {Array.from({length:5},(_,i)=><Timber key={i} p={[0,0.18,1.65+i*0.22]} s={[0.82,0.065,0.06]} c="#7f775d"/>)}
    </group>
    <group position={[-18,groundHeight(-18,-14),-14]}>{[-1,1].map(i=><Timber key={i} p={[i*1.3,1.8,0]} s={[0.12,3.6,0.12]} c="#8e7b5d"/>)}{Array.from({length:9},(_,i)=><Timber key={i} p={[-1.4+i*0.35,3.6,0]} s={[0.12,0.16,2.6]} c="#b2a083"/>)}<Timber p={[0,0.45,0]} s={[2.7,0.12,1.1]} c="#b3a387"/></group>
    <Geranium position={[7.3,0,-6.5]} scale={0.6}/><Geranium position={[-14.5,groundHeight(-14.5,3.2),3.2]} scale={0.65} pink/>
  </>;
}
