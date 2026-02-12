import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import { Vec3 } from 'vec3'
import type { Config, Vec3Like } from '../config'
import { distSq, lexKey, posKey } from '../util/posKey'
import type { ContainerBlock, FrameLabel, FrameMapping, ScanResult } from './types'

type Candidate = ContainerBlock & { distanceSq: number }

export function isAcceptableContainerName(
  name: string,
  acceptable: Set<string>,
  includeShulkerBoxes: boolean
): boolean {
  if (acceptable.has(name)) return true
  if (includeShulkerBoxes && name.endsWith('_shulker_box')) return true
  return false
}

export function collectCandidateContainers(opts: {
  bot: Bot
  framePos: Vec3Like
  searchRadius: number
  acceptable: Set<string>
  includeShulkerBoxes: boolean
}): ContainerBlock[] {
  const { bot, framePos, searchRadius, acceptable, includeShulkerBoxes } = opts

  const candidates: ContainerBlock[] = []
  const r2 = searchRadius * searchRadius
  const base = new Vec3(framePos.x, framePos.y, framePos.z)

  // Deterministic scan order: y, z, x.
  for (let dy = -searchRadius; dy <= searchRadius; dy++) {
    for (let dz = -searchRadius; dz <= searchRadius; dz++) {
      for (let dx = -searchRadius; dx <= searchRadius; dx++) {
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 > r2) continue

        const pos = base.offset(dx, dy, dz)
        const block = bot.blockAt(pos)
        if (!block) continue

        const name = block.name
        if (!isAcceptableContainerName(name, acceptable, includeShulkerBoxes)) continue

        candidates.push({
          pos: { x: block.position.x, y: block.position.y, z: block.position.z },
          blockName: name
        })
      }
    }
  }

  // Deterministic: sort by distance to frame, then lexicographically by position.
  candidates.sort((a, b) => {
    const da = distSq(a.pos, framePos)
    const db = distSq(b.pos, framePos)
    if (da !== db) return da - db
    return lexKey(a.pos).localeCompare(lexKey(b.pos))
  })

  return candidates
}

export function chooseNearestCandidate(
  frame: FrameLabel,
  candidates: ContainerBlock[]
): { candidate?: Candidate; ambiguous: boolean } {
  if (candidates.length === 0) return { ambiguous: false }

  const best = candidates[0]
  const bestD2 = distSq(frame.pos, best.pos)

  // Ambiguity rule: if any other candidate has equal best distance, refuse mapping.
  for (let i = 1; i < candidates.length; i++) {
    const d2 = distSq(frame.pos, candidates[i].pos)
    if (d2 === bestD2) return { ambiguous: true }
    if (d2 > bestD2) break
  }

  return { candidate: { ...best, distanceSq: bestD2 }, ambiguous: false }
}

export function mapFramesToContainers(opts: {
  bot: Bot
  frames: FrameLabel[]
  config: Pick<Config, 'scan' | 'containers'>
  logger: Logger
}): ScanResult {
  const { bot, frames, config, logger } = opts
  const mappings: FrameMapping[] = []
  let ambiguousFrames = 0
  let unmappedFrames = 0

  for (const frame of frames) {
    const candidates = collectCandidateContainers({
      bot,
      framePos: frame.pos,
      searchRadius: config.scan.frameContainerSearchRadius,
      acceptable: config.containers.acceptableBlocks,
      includeShulkerBoxes: config.containers.includeShulkerBoxes
    })

    const { candidate, ambiguous } = chooseNearestCandidate(frame, candidates)
    if (ambiguous) {
      ambiguousFrames += 1
      logger.warn(
        { framePos: frame.pos, itemType: frame.itemType, candidates: candidates.slice(0, 3) },
        'Ambiguous frame→container mapping (equidistant containers). Move frame or reduce radius.'
      )
      continue
    }
    if (!candidate) {
      unmappedFrames += 1
      logger.warn(
        { framePos: frame.pos, itemType: frame.itemType },
        'No container found near frame within FRAME_CONTAINER_SEARCH_RADIUS'
      )
      continue
    }

    mappings.push({
      frame,
      container: { pos: candidate.pos, blockName: candidate.blockName },
      distanceSq: candidate.distanceSq
    })
  }

  // Deterministic ordering: frame entityId, then container position.
  mappings.sort((a, b) => {
    if (a.frame.entityId !== b.frame.entityId) return a.frame.entityId - b.frame.entityId
    return lexKey(a.container.pos).localeCompare(lexKey(b.container.pos))
  })

  return { framesSeen: frames.length, mappings, ambiguousFrames, unmappedFrames }
}

export function dedupeContainers(
  mappings: FrameMapping[]
): Map<string, { container: ContainerBlock; itemTypes: Set<number> }> {
  const byPos = new Map<string, { container: ContainerBlock; itemTypes: Set<number> }>()
  for (const m of mappings) {
    const key = posKey(m.container.pos)
    const existing = byPos.get(key)
    if (!existing) {
      byPos.set(key, { container: m.container, itemTypes: new Set([m.frame.itemType]) })
    } else {
      existing.itemTypes.add(m.frame.itemType)
    }
  }
  return byPos
}
