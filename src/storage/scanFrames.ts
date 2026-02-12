import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import type { Vec3Like } from '../config'
import { distSq } from '../util/posKey'
import type { FrameLabel } from './types'

type MetaLike = { value?: unknown } | unknown

function getMetaValue(meta: MetaLike): unknown {
  if (meta && typeof meta === 'object' && 'value' in meta) {
    return (meta as { value?: unknown }).value
  }
  return meta
}

function slotToItemType(slotUnknown: unknown): number | null {
  if (!slotUnknown || typeof slotUnknown !== 'object') return null

  // Protocol Slot object typically has present/itemId/itemCount.
  const slot = slotUnknown as any
  if (slot.present === false) return null
  const itemId = slot.itemId ?? slot.id ?? slot.type
  if (typeof itemId !== 'number' || itemId < 0) return null
  return itemId
}

export function scanLabeledFrames(opts: {
  bot: Bot
  center: Vec3Like
  radius: number
  frameItemMetadataIndex: number
  logger: Logger
}): { framesSeen: number; labels: FrameLabel[] } {
  const { bot, center, radius, frameItemMetadataIndex, logger } = opts
  const r2 = radius * radius

  let framesSeen = 0
  const labels: FrameLabel[] = []

  for (const entity of Object.values(bot.entities)) {
    const name = (entity as any).name as string | undefined
    if (name !== 'item_frame' && name !== 'glow_item_frame') continue

    const pos = entity.position
    if (!pos) continue

    const p: Vec3Like = { x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) }
    if (distSq(p, center) > r2) continue

    framesSeen += 1

    const metaArr = (entity as any).metadata as any[] | undefined
    const meta = metaArr ? metaArr[frameItemMetadataIndex] : undefined
    const slot = getMetaValue(meta)
    const itemType = slotToItemType(slot)
    if (itemType == null) continue

    const itemName = (bot as any).registry?.items?.[itemType]?.name
    if (!itemName) {
      logger.debug({ itemType }, 'Frame label itemType not in registry (still usable)')
    }

    labels.push({
      entityId: entity.id,
      pos: p,
      entityName: name,
      itemType,
      itemName
    })
  }

  // Deterministic ordering: entityId ascending.
  labels.sort((a, b) => a.entityId - b.entityId)

  return { framesSeen, labels }
}
