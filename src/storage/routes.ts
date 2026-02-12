import { distSq, lexKey, posKey } from '../util/posKey'
import type { FrameMapping, RouteEntry, Routes } from './types'

export function buildRoutes(mappings: FrameMapping[]): Routes {
  const routes: Routes = new Map()

  // De-dupe within an itemType by container pos: keep minimum distance.
  const tmp = new Map<number, Map<string, RouteEntry>>()

  for (const m of mappings) {
    const itemType = m.frame.itemType
    const key = posKey(m.container.pos)
    let byContainer = tmp.get(itemType)
    if (!byContainer) {
      byContainer = new Map<string, RouteEntry>()
      tmp.set(itemType, byContainer)
    }

    const existing = byContainer.get(key)
    const distanceSq = m.distanceSq ?? distSq(m.frame.pos, m.container.pos)
    if (!existing || distanceSq < existing.distanceSq) {
      byContainer.set(key, { container: m.container, distanceSq })
    }
  }

  for (const [itemType, byContainer] of tmp.entries()) {
    const entries = Array.from(byContainer.values())
    entries.sort((a, b) => {
      if (a.distanceSq !== b.distanceSq) return a.distanceSq - b.distanceSq
      return lexKey(a.container.pos).localeCompare(lexKey(b.container.pos))
    })
    routes.set(itemType, entries)
  }

  return routes
}

export function routesSummary(routes: Routes): { routesCount: number; exampleItemTypes: number[] } {
  const keys = Array.from(routes.keys()).sort((a, b) => a - b)
  return { routesCount: keys.length, exampleItemTypes: keys.slice(0, 10) }
}
