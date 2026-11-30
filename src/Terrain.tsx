import { useEffect, useMemo } from 'react';
import * as T from 'three';
import { useGame } from './store';
import { groundHeight, noise, pathWear } from './landscape';

const loader = new T.TextureLoader();
const maps = new Map<string,T.Texture>();
export function photoMap(name: string, color = false, repeat = 1) {
  const key = `${name}:${repeat}`;
  if(!maps.has(key)) {
    const t = loader.load(`/materials/${name}.jpg`); t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=8;
    if(color)t.colorSpace=T.SRGBColorSpace;maps.set(key,t);
  }return maps.get(key)!;
}
export function photoMaterial(kind: string, color = '#ffffff', repeat = 1) {
  return new T.MeshStandardMaterial({color, map:photoMap(`${kind}-Diffuse`,true,repeat), normalMap:photoMap(`${kind}-nor_gl`,false,repeat), roughnessMap:photoMap(`${kind}-Rough`,false,repeat), normalScale:new T.Vector2(0.55,0.55), roughness:0.98});
}
export function Terrain() {
  const grass = useGame(s=>s.style.grass);
  const geometry=useMemo(()=>{
    const g=new T.PlaneGeometry(220,220,280,280);g.rotateX(-Math.PI/2);
    const p=g.attributes.position, colors=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);p.setY(i,groundHeight(x,z)-0.012);
      const wear=pathWear(x,z), variation=noise(x*0.1,z*0.1);
      colors.set([wear, variation, Math.max(0,Math.min(1,(Math.abs(x)-24)/5))],i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals();return g;
  },[]);
  const mat=useMemo(()=>{
    const m=photoMaterial('grass');m.vertexColors=true;
    m.onBeforeCompile=shader=>{
      shader.uniforms.dirtMap={value:photoMap('earth-Diffuse',true)};
      shader.uniforms.dirtNormal={value:photoMap('earth-nor_gl')};
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 groundPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPosition=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D dirtMap;\nuniform sampler2D dirtNormal;\nvarying vec3 groundPosition;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 groundUv=groundPosition.xz*0.42;
        vec3 turf=texture2D(map,groundUv).rgb;
        vec3 soil=texture2D(dirtMap,groundUv*0.86).rgb;
        float breakup=texture2D(dirtMap,groundUv*0.17).r;
        float pathBlend=smoothstep(0.12,0.78,vColor.r+breakup*0.24);
        vec3 fieldTint=mix(vec3(0.66,1.08,0.55),vec3(1.03,1.08,0.68),vColor.g);
        diffuseColor.rgb*=mix(turf*fieldTint,soil*vec3(1.13,1.06,0.94),pathBlend);
      `).replace('#include <color_fragment>','');
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        vec2 detailUv=groundPosition.xz*0.42;
        vec3 mapN=mix(texture2D(normalMap,detailUv).xyz,texture2D(dirtNormal,detailUv*0.86).xyz,vColor.r)*2.0-1.0;
        mapN.xy*=normalScale;
        normal=normalize(tbn*mapN);
      `);
    };
    m.customProgramCacheKey=()=> 'authored-ground-v2';return m;
  },[]);
  useEffect(()=>{mat.color.set(grass).lerp(new T.Color('#ffffff'),0.77);},[grass,mat]);
  return <mesh geometry={geometry} material={mat} receiveShadow />;
}
