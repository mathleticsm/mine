import { describe, expect, it } from 'vitest'
import { chooseNearestCandidate, isAcceptableContainerName } from '../src/storage/mapFramesToContainers'
import type { FrameLabel, ContainerBlock } from '../src/storage/types'

describe('mapFramesToContainers helpers', () => {
  it('accepts exact container names and shulker boxes when enabled', () => {
    const acceptable = new Set(['chest', 'barrel'])
    expect(isAcceptableContainerName('chest', acceptable, false)).toBe(true)
    expect(isAcceptableContainerName('blue_shulker_box', acceptable, false)).toBe(false)
    expect(isAcceptableContainerName('blue_shulker_box', acceptable, true)).toBe(true)
  })

  it('chooses nearest container deterministically', () => {
    const frame: FrameLabel = {
      entityId: 1,
      entityName: 'item_frame',
      pos: { x: 0, y: 64, z: 0 },
      itemType: 1
    }

    const candidates: ContainerBlock[] = [
      { pos: { x: 2, y: 64, z: 0 }, blockName: 'chest' },
      { pos: { x: 1, y: 64, z: 0 }, blockName: 'barrel' }
    ]

    const res = chooseNearestCandidate(frame, candidates)
    expect(res.ambiguous).toBe(false)
    expect(res.candidate?.pos).toEqual({ x: 1, y: 64, z: 0 })
  })

  it('flags ambiguous mapping when equidistant containers exist', () => {
    const frame: FrameLabel = {
      entityId: 1,
      entityName: 'item_frame',
      pos: { x: 0, y: 64, z: 0 },
      itemType: 1
    }

    const candidates: ContainerBlock[] = [
      { pos: { x: 1, y: 64, z: 0 }, blockName: 'chest' },
      { pos: { x: -1, y: 64, z: 0 }, blockName: 'barrel' }
    ]

    const res = chooseNearestCandidate(frame, candidates)
    expect(res.ambiguous).toBe(true)
    expect(res.candidate).toBeUndefined()
  })
})
