// Follow camera offset is (sin(angle), height, cos(angle)). A free camera at
// that position must keep the same positive yaw to look back toward the bird.
export function freeCameraRotation(angle: number, pitch: number) {
  return { x: -Math.atan(Math.sin(pitch)), y: angle };
}
export const cameraDebug = { birdNdc: { x: 0, y: 0, z: 0 }, followDistance: 0 };
