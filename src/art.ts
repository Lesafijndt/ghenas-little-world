import * as T from 'three';
import { noise, random, fract } from './landscape';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export type V3 = [number, number, number];
export type Surface = 'plaster' | 'stone' | 'brick' | 'roof' | 'wood' | 'bark' | 'terracotta' | 'linen' | 'feather' | 'fur';
const textures = new Map<string, { map: T.CanvasTexture; normalMap: T.CanvasTexture; roughnessMap: T.CanvasTexture }>();
function canvas(size = 256) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
export function surfaceMaps(kind: Surface) {
  if (textures.has(kind)) return textures.get(kind)!;
  const size = 256, albedo = canvas(size), bump = canvas(size), rough = canvas(size);
  const ac = albedo.getContext('2d')!, bc = bump.getContext('2d')!, rc = rough.getContext('2d')!;
  const pixels = ac.createImageData(size, size), normal = bc.createImageData(size, size), roughness = rc.createImageData(size, size);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const micro = random(x * 1.17 + y * 257), macro = noise(u * 9, v * 9), fine = noise(u * 55, v * 55);
    let value = 0.81 + (macro - 0.5) * 0.12 + (micro - 0.5) * 0.09, h = fine * 0.3 + micro * 0.15;
    if (kind === 'stone' || kind === 'brick') {
      const rows = kind === 'stone' ? 4 : 8, cols = kind === 'stone' ? 3 : 4;
      const row = Math.floor(v * rows), uCell = fract(u * cols + (row % 2) * 0.5), vCell = fract(v * rows);
      const mortar = Math.min(uCell, 1 - uCell) < 0.017 || Math.min(vCell, 1 - vCell) < 0.035;
      value += (random(row * 31 + Math.floor(u * cols + (row % 2) * 0.5)) - 0.5) * 0.19;
      if (mortar) { value = kind === 'brick' ? 0.48 : 0.6; h = 0; } else h += 0.5;
    }
    if (kind === 'wood' || kind === 'bark') {
      const grain = Math.sin(u * (kind === 'bark' ? 190 : 110) + Math.sin(v * 12) * 2 + noise(u * 8, v * 3) * 9);
      value -= Math.pow(Math.abs(grain), 9) * 0.21;
      value += (noise(u * 4, v * 28) - 0.5) * 0.12;
      h = Math.abs(grain) * 0.4 + fine * 0.18;
    }
    if (kind === 'roof') {
      const ridge = Math.sin(u * Math.PI * 16), seam = fract(v * 8) < 0.035;
      value += ridge * 0.09; if (seam) value *= 0.62;
      h = seam ? 0 : 0.5 + ridge * 0.3;
    }
    if (kind === 'linen') { value += (x % 3 === 0 || y % 3 === 0) ? -0.13 : 0; h = value; }
    if (kind === 'feather' || kind === 'fur') {
      const grain = Math.sin(x * 2.6 + Math.sin(y * 0.27) * 2);
      value = 0.91 + grain * 0.009 + (micro - 0.5) * 0.025; h = grain * 0.018 + fine * 0.02;
    }
    const i = (y * size + x) * 4;
    for (let k = 0; k < 3; k++) { pixels.data[i + k] = value * 255; roughness.data[i + k] = 210 + fine * 40; }
    pixels.data[i + 3] = roughness.data[i + 3] = 255;
    heights[y * size + x] = h;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (a: number, b: number) => heights[((b + size) % size) * size + (a + size) % size];
    const n = new T.Vector3((at(x - 1, y) - at(x + 1, y)) * 1.5, (at(x, y - 1) - at(x, y + 1)) * 1.5, 1).normalize();
    const i = (y * size + x) * 4;
    normal.data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], i);
  }
  ac.putImageData(pixels, 0, 0); bc.putImageData(normal, 0, 0); rc.putImageData(roughness, 0, 0);
  const make = (c: HTMLCanvasElement, color = false) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  const result = { map: make(albedo, true), normalMap: make(bump), roughnessMap: make(rough) };
  textures.set(kind, result); return result;
}
const materials = new Map<string, T.MeshStandardMaterial>();
export function material(kind: Surface, color: string, metalness = 0) {
  const key = `${kind}:${color}:${metalness}`;
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ ...surfaceMaps(kind), color, roughness: 0.88, normalScale: new T.Vector2(kind === 'feather' || kind === 'fur' ? 0.025 : 0.48, kind === 'feather' || kind === 'fur' ? 0.025 : 0.48), metalness }));
  return materials.get(key)!;
}
// Smooth connected elliptical rings. Each cross-section has its own center and radii.
export function loft(rings: [number, number, number, number, number][], segments = 24) {
  // Interpolate longitudinal sections so silhouettes do not expose ring corners.
  const source=rings;
  const centerCurve=new T.CatmullRomCurve3(source.map(r=>new T.Vector3(r[0],r[1],r[2])),false,'centripetal');
  const radiiCurve=new T.CatmullRomCurve3(source.map(r=>new T.Vector3(r[3],r[4],0)),false,'centripetal');
  rings=Array.from({length:(source.length-1)*5+1},(_,i)=>{const t=i/((source.length-1)*5),c=centerCurve.getPoint(t),r=radiiCurve.getPoint(t);return [c.x,c.y,c.z,Math.max(.0001,r.x),Math.max(.0001,r.y)];});
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j < rings.length; j++) {
    const [x, y, z, rx, rz] = rings[j];
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2;
      p.push(x + Math.cos(a) * rx, y, z + Math.sin(a) * rz); uv.push(i / segments, j / (rings.length - 1));
      if (j < rings.length - 1 && i < segments) { const n = j * (segments + 1) + i; ix.push(n, n + segments + 1, n + 1, n + 1, n + segments + 1, n + segments + 2); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function tube(points: V3[], radii: number[], segments = 32, sides = 8) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const frames = curve.computeFrenetFrames(segments, false), p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= segments; j++) {
    const t = j / segments, pos = curve.getPointAt(t), ri = t * (radii.length - 1), r = T.MathUtils.lerp(radii[Math.floor(ri)], radii[Math.min(radii.length - 1, Math.floor(ri) + 1)], fract(ri));
    for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, v = pos.clone().addScaledVector(frames.normals[j], Math.cos(a) * r).addScaledVector(frames.binormals[j], Math.sin(a) * r); p.push(v.x, v.y, v.z); uv.push(i / sides, t * 3); if (j < segments && i < sides) {const n = j * (sides + 1) + i; ix.push(n,n + 1,n + sides + 1,n + 1,n + sides + 2,n + sides + 1);} }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function combine(geometries: T.BufferGeometry[]) { const result = mergeGeometries(geometries); geometries.forEach(g => g.dispose()); return result!; }
// Curved leaf / feather with a raised central rib, a tapered tip and a folded surface.
export function blade(length = 1, width = 0.18, bend = 0.3, segments = 8) {
  const p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let j = 0; j <= segments; j++) { const t = j / segments, w = Math.pow(Math.sin(Math.PI * t),0.8) * width * 0.5;
    for (let i = 0; i < 3; i++) { p.push((i - 1) * w, t * length, t * t * bend + (i === 1 ? w * 0.18 : 0)); uv.push(i / 2,t); }
    if (j < segments) {const n=j*3; ix.push(n,n+3,n+1,n+1,n+3,n+4,n+1,n+4,n+2,n+2,n+4,n+5);}
  }
  const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
let leaf: T.CanvasTexture | undefined;
export function leafTexture() {
  if (leaf) return leaf;
  const c=canvas(256), ctx=c.getContext('2d')!;
  ctx.strokeStyle='#83905c';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(128,249);ctx.bezierCurveTo(118,170,139,90,128,12);ctx.stroke();
  for(let j=0;j<6;j++)for(const side of [-1,1]){
    ctx.save();ctx.translate(128,220-j*32);ctx.rotate(side*(0.8+j*0.035));
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-17,-16,-18,-39,0,-61);ctx.bezierCurveTo(19,-40,19,-15,0,0);
    const g=ctx.createLinearGradient(-18,0,18,-60);g.addColorStop(0,'#687d44');g.addColorStop(0.5,'#a9b775');g.addColorStop(1,'#7e9954');ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle='#bcc689';ctx.lineWidth=0.8;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-57);ctx.stroke();
    ctx.lineWidth=0.45;for(let k=0;k<5;k++){const y=-8-k*9,w=Math.sin((k+1)/7*Math.PI)*14;ctx.beginPath();ctx.moveTo(-w,y-8);ctx.lineTo(0,y);ctx.lineTo(w,y-8);ctx.stroke();}ctx.restore();
  }
  leaf=new T.CanvasTexture(c);leaf.colorSpace=T.SRGBColorSpace;leaf.anisotropy=4;return leaf;
}
export function leafMaterial() { return new T.MeshStandardMaterial({ map: leafTexture(), side:T.DoubleSide, alphaTest:0.45, roughness:0.88, color:'#d5e4aa' }); }
