import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as T from 'three';
import { sim, useGame } from './store';
const vertex=`varying vec3 worldDir; void main(){ worldDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const fragment=`precision highp float;
varying vec3 worldDir;
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 cloudColor; uniform vec3 sunDirection;uniform float clockTime;uniform float cloudCover;uniform float nightAmount;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float f=0.0,a=0.5;for(int i=0;i<5;i++){f+=noise(p)*a;p=p*2.03+vec2(7.1,4.3);a*=0.5;}return f;}
void main(){
vec3 d=normalize(worldDir);float h=max(d.y,0.0);vec3 color=mix(horizon,zenith,pow(h,0.55));
vec2 uv=d.xz/(h+0.25)*2.5+vec2(clockTime*0.001,0.0);
float cloud=fbm(uv*vec2(1.0,2.4));float mask=smoothstep(0.57-cloudCover*0.16,0.76-cloudCover*0.15,cloud)*smoothstep(-0.02,0.2,h);
vec3 shade=mix(cloudColor*0.76,cloudColor,smoothstep(0.4,0.73,cloud));color=mix(color,shade,mask*0.86);
float sun=dot(d,sunDirection);color+=vec3(1.0,0.7,0.38)*pow(max(sun,0.0),60.0)*0.14*(1.0-nightAmount);color=mix(color,vec3(1.0,0.89,0.68),smoothstep(0.9996,0.9999,sun)*(1.0-nightAmount));
gl_FragColor=vec4(color,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function Environment(){
  const sun=useRef<T.DirectionalLight>(null),hemi=useRef<T.HemisphereLight>(null),rain=useRef<T.Points>(null),stars=useRef<T.Group>(null);
  const quality=useGame(s=>s.quality),weather=useGame(s=>s.weather),{scene,gl}=useThree();
  const sky=useMemo(()=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:new T.Color('#6b93b8')},horizon:{value:new T.Color('#e5d9c1')},cloudColor:{value:new T.Color('#e6e6df')},sunDirection:{value:new T.Vector3(-0.7,0.5,-0.4).normalize()},clockTime:{value:0},cloudCover:{value:0.4},nightAmount:{value:0}}}),[]);
  const positions=useMemo(()=>new Float32Array(Array.from({length:1500},(_,i)=>Math.sin(i*127.3)*32)),[]);
  useFrame(()=>{
    const night=sim.time<5.8||sim.time>20, golden=sim.time>16.5&&sim.time<=20,overcast=weather==='Rain'||weather==='Cloudy';
    const horizon=night?'#1e2b47':overcast?'#a8b2b7':golden?'#e7b79e':'#d3dfdc';
    sky.uniforms.zenith.value.set(night?'#0a142b':overcast?'#657d90':golden?'#6e7caa':'#6b99c3');
    sky.uniforms.horizon.value.set(horizon);sky.uniforms.cloudColor.value.set(night?'#263149':golden?'#d5b4ba':'#e5e5df');sky.uniforms.nightAmount.value=night?1:0;
    sky.uniforms.clockTime.value=sim.elapsed;sky.uniforms.cloudCover.value=overcast?1.5:0.35;
    if(!(scene.fog instanceof T.Fog))scene.fog=new T.Fog(horizon,45,180);scene.fog.color.set(horizon);scene.fog.near=weather==='Mist'?14:55;scene.fog.far=weather==='Mist'?75:180;
    if(sun.current){sun.current.position.set(golden?-35:-18,golden?12:25,golden?28:16);sun.current.intensity=night?0.42:overcast?1.1:golden?2.65:2.5;sun.current.color.set(night?'#a1b6e4':golden?'#ffca88':'#fff2dc');sky.uniforms.sunDirection.value.copy(sun.current.position).normalize();}
    if(hemi.current){hemi.current.intensity=night?0.45:1.65;hemi.current.color.set(night?'#738ab4':golden?'#a9bbdf':'#c1d9e9');hemi.current.groundColor.set(night?'#222b32':'#6b7150');}
    gl.toneMappingExposure=night?0.8:golden?0.97:1.02;
    if(rain.current)rain.current.position.y=-((sim.elapsed*9)%22);
    if(stars.current)stars.current.visible=night;
  });
  return <>
    <mesh material={sky} renderOrder={-100}><sphereGeometry args={[400,24,16]}/></mesh>
    <ambientLight intensity={0.32}/><hemisphereLight ref={hemi} args={['#c1d9e9','#6b7150',1.65]}/>
    <directionalLight ref={sun} position={[-18,25,16]} castShadow shadow-mapSize={quality==='high'?[2048,2048]:[1024,1024]} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={100} shadow-bias={-0.00012} shadow-normalBias={0.025} shadow-radius={3}/>
    <group ref={stars}><Stars radius={200} depth={30} count={1200} factor={2.5} fade/></group>
    <pointLight position={[8.65,2.1,-9.5]} color="#ffc17a" intensity={3} distance={7} decay={2}/>
    {weather==='Rain'&&<points ref={rain}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial color="#d9e5ed" size={0.035} transparent opacity={0.6}/></points>}
  </>;
}
