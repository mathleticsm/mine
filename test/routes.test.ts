import { describe, expect, it } from 'vitest'
import { buildRoutes } from '../src/storage/routes'
import { resolveDestinations } from '../src/storage/routeResolver'
import type { FrameMapping } from '../src/storage/types'

describe('routes', () => {
  it('orders destinations by distance and de-dupes by container', () => {
    const mappings: FrameMapping[] = [
      {
        frame: { entityId: 1, entityName: 'item_frame', pos: { x: 0, y: 64, z: 0 }, itemType: 1 },
        container: { pos: { x: 3, y: 64, z: 0 }, blockName: 'chest' },
        distanceSq: 9
      },
      {
        frame: { entityId: 2, entityName: 'item_frame', pos: { x: 0, y: 64, z: 0 }, itemType: 1 },
        container: { pos: { x: 1, y: 64, z: 0 }, blockName: 'barrel' },
        distanceSq: 1
      },
      // same container again, worse distance -> should be ignored
      {
        frame: { entityId: 3, entityName: 'item_frame', pos: { x: 0, y: 64, z: 0 }, itemType: 1 },
        container: { pos: { x: 1, y: 64, z: 0 }, blockName: 'barrel' },
        distanceSq: 4
      }
    ]

    const routes = buildRoutes(mappings)
    const r = routes.get(1)
    expect(r).toBeTruthy()
    expect(r?.length).toBe(2)
    expect(r?.[0].container.blockName).toBe('barrel')
    expect(r?.[1].container.blockName).toBe('chest')
  })

  it('uses overflow only when no labeled route exists', () => {
    const routes = new Map<number, any>()
    const none = resolveDestinations(5, routes, { x: 0, y: 64, z: 0 })
    expect(none.length).toBe(1)
    expect(none[0].kind).toBe('overflow')

    const withRoute = new Map<number, any>([[5, [{ container: { pos: { x: 1, y: 64, z: 0 }, blockName: 'chest' }, distanceSq: 1 }]]])
    const labeled = resolveDestinations(5, withRoute as any, { x: 0, y: 64, z: 0 })
    expect(labeled.length).toBe(1)
    expect(labeled[0].kind).toBe('labeled')
  })
})
