import type { Vec3Like } from '../config'
import type { RouteEntry, Routes } from './types'

export type ResolvedDestination = { kind: 'labeled' | 'overflow'; entry: RouteEntry | { container: { pos: Vec3Like; blockName: 'overflow' }; distanceSq: number } }

export function resolveDestinations(itemType: number, routes: Routes, overflowPos?: Vec3Like): ResolvedDestination[] {
  const labeled = (routes.get(itemType) ?? []).map((entry) => ({ kind: 'labeled' as const, entry }))
  if (labeled.length > 0) return labeled
  if (!overflowPos) return []
  return [
    {
      kind: 'overflow' as const,
      entry: {
        container: { pos: overflowPos, blockName: 'overflow' },
        distanceSq: Number.POSITIVE_INFINITY
      }
    }
  ]
}
