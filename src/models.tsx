export function Ball({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c = "#fff",
  ...rest
}: any) {
  return (
    <mesh position={p} scale={s} castShadow receiveShadow {...rest}>
      <sphereGeometry args={[1, 16, 12]} />
      <meshStandardMaterial color={c} roughness={0.9} />
    </mesh>
  );
}
export function Box({
  p = [0, 0, 0],
  s = [1, 1, 1],
  c = "#fff",
  ...rest
}: any) {
  return (
    <mesh position={p} scale={s} castShadow receiveShadow {...rest}>
      <boxGeometry />
      <meshStandardMaterial color={c} roughness={0.9} />
    </mesh>
  );
}
export function Pole({
  p = [0, 0, 0],
  r = 0.1,
  h = 1,
  c = "#88714d",
  ...rest
}: any) {
  return (
    <mesh position={p} castShadow receiveShadow {...rest}>
      <cylinderGeometry args={[r, r * 1.15, h, 10]} />
      <meshStandardMaterial color={c} roughness={1} />
    </mesh>
  );
}
