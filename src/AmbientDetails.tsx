import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {blade,combine,material,tube,type V3} from './art';
import {Timber} from './Architecture';
import {sim,useGame} from './store';
import {groundHeight,random,trackCenter} from './landscape';
export function AmbientDetails(){
  const chime=useRef<T.Group>(null),car=useRef<T.Group>(null),wings=useRef<T.Group[]>([]);
  const branch=useMemo(()=>tube([[-11.4,3.55,-5],[-10.5,3.65,-5],[-9.6,3.65,-5],[-8.5,3.9,-5.1]],[0.13,0.12,0.09,0.03],28,10),[]);
  const pebbles=useRef<T.InstancedMesh>(null),stones=useMemo(()=>new T.IcosahedronGeometry(1,1),[]);
  useMemo(()=>{ // The bumpy form is shared by all roadside gravel instances.
    const p=stones.attributes.position;for(let i=0;i<p.count;i++){const n=0.8+random(i)*0.3;p.setXYZ(i,p.getX(i)*n,p.getY(i)*n,p.getZ(i)*n);}stones.computeVertexNormals();
  },[stones]);
  useFrame(()=>{
    if(chime.current)chime.current.rotation.z=useGame.getState().reduced?0:Math.sin(sim.elapsed*1.2)*0.045;
    if(car.current)car.current.visible=sim.event.includes('parked');
    wings.current.forEach((w,i)=>{if(!w)return;const t=sim.elapsed*(useGame.getState().reduced?0.1:0.55)+i;w.position.set(-6+Math.sin(t)*2,1.1+Math.sin(t*2)*0.4,10+Math.cos(t*0.7)*2);w.rotation.y=t;w.children.forEach((c,j)=>c.rotation.z=Math.sin(t*15)*(j?1:-1)*0.8);});
  });
  // Ref callback writes the static scatter once when the mesh is mounted.
  const scatter=(mesh:T.InstancedMesh|null)=>{pebbles.current=mesh;if(!mesh)return;const o=new T.Object3D(),c=new T.Color();for(let i=0;i<500;i++){const z=random(i*3)*46-23,x=trackCenter(z)+(i%2?0.8:-0.8)+(random(i)*2-1)*0.55;const r=0.018+random(i*4)*0.06;o.position.set(x,groundHeight(x,z)+r*0.2,z);o.rotation.set(i,i*2,i*3);o.scale.set(r,r*0.38,r*0.8);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);c.setHSL(0.11,0.08,0.38+random(i*7)*0.24);mesh.setColorAt(i,c);}mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;mesh.computeBoundingSphere();};
  return <>
    <mesh geometry={branch} material={material('bark','#88755a')} castShadow receiveShadow/>
    <instancedMesh ref={scatter} args={[stones,undefined,500]} receiveShadow><meshStandardMaterial roughness={1}/></instancedMesh>
    <group position={[5,0,-11]}>
      <Timber p={[0,1.9,0]} s={[0.075,3.8,0.075]} c="#9a8c70"/>
      <Timber p={[-0.34,3.7,0]} s={[0.72,0.07,0.075]} c="#9a8c70"/>
      <group ref={chime} position={[-0.5,3.65,0]}>{Array.from({length:5},(_,i)=><group key={i} position={[(i-2)*0.1,0,0]}><mesh position={[0,-0.18,0]}><cylinderGeometry args={[0.003,0.003,0.36,4]}/><meshStandardMaterial color="#5f6050"/></mesh><mesh position={[0,-0.5-(i%3)*0.07,0]}><cylinderGeometry args={[0.02,0.02,0.4+(i%3)*0.14,8]}/><meshStandardMaterial color="#b5aa83" metalness={0.75} roughness={0.3}/></mesh></group>)}</group>
    </group>
    {Array.from({length:6},(_,i)=><group key={i} ref={e=>{if(e)wings.current[i]=e;}}>{[-1,1].map(side=><mesh key={side} position={[side*0.06,0,0]} rotation={[-Math.PI/2,0,side*0.3]} geometry={blade(0.18,0.16,0.01,8)}><meshStandardMaterial color={i%2?'#e8ba6c':'#d8cbb9'} side={T.DoubleSide}/></mesh>)}</group>)}
    <group ref={car} position={[-20,0.4,-25]}>
      <Timber p={[0,0.47,0]} s={[1.85,0.75,3.8]} c="#7c8980" radius={0.16}/>
      <Timber p={[0,1.04,-0.22]} s={[1.63,0.75,2.1]} c="#819187" radius={0.18}/>
      <Timber p={[0,1.06,0.85]} s={[1.44,0.48,0.03]} c="#526b70" radius={0.035}/>
      <Timber p={[0,0.38,1.91]} s={[1.7,0.16,0.1]} c="#474f4d"/>
      {[-1,1].flatMap(x=>[-1,1].map(z=><mesh key={`${x}${z}`} position={[x*0.86,0.02,z*1.2]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.34,0.34,0.2,20]}/><meshStandardMaterial color="#333735" roughness={0.95}/></mesh>))}
    </group>
  </>;
}
