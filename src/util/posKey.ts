import type { Vec3Like } from '../config'

export function posKey(pos: Vec3Like): string {
  return `${pos.x},${pos.y},${pos.z}`
}

export function parsePosKey(key: string): Vec3Like {
  const [x, y, z] = key.split(',').map((v) => parseInt(v, 10))
  return { x, y, z }
}

export function distSq(a: Vec3Like, b: Vec3Like): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = a.z - b.z
  return dx * dx + dy * dy + dz * dz
}

export function lexKey(pos: Vec3Like): string {
  return `${pos.x.toString().padStart(6, '0')}:${pos.y.toString().padStart(6, '0')}:${pos.z
    .toString()
    .padStart(6, '0')}`
}
