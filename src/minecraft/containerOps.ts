import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import { Vec3 } from 'vec3'
import type { Vec3Like } from '../config'
import { gotoNear } from './movement'

/**
 * Minimal runtime shape we rely on from Mineflayer's openContainer().
 * We keep this as a structural type to avoid depending on Mineflayer's TS typings drift.
 */
export type OpenedContainer = {
  slots: Array<any>
  inventoryStart: number
  close: () => void
  deposit: (itemType: number, metadata: number | null, count: number, nbt?: any) => Promise<void>
  withdraw: (itemType: number, metadata: number | null, count: number, nbt?: any) => Promise<void>
}

export function getStorageSectionItems(container: OpenedContainer): Array<any> {
  // Prismarine-windows Window: storage section is [0, inventoryStart).
  const end = typeof container.inventoryStart === 'number' ? container.inventoryStart : 0
  const items: any[] = []
  for (let i = 0; i < end; i++) {
    const it = container.slots[i]
    if (it) items.push(it)
  }
  return items
}

export async function withOpenedContainer<T>(opts: {
  bot: Bot
  pos: Vec3Like
  goalRange: number
  logger: Logger
  fn: (container: OpenedContainer) => Promise<T>
}): Promise<T> {
  const { bot, pos, goalRange, logger, fn } = opts

  await gotoNear(bot, pos, goalRange)

  const block = bot.blockAt(new Vec3(pos.x, pos.y, pos.z))
  if (!block) throw new Error(`No block loaded at ${pos.x},${pos.y},${pos.z}`)

  let container: OpenedContainer | null = null
  try {
    container = (await bot.openContainer(block)) as unknown as OpenedContainer
    return await fn(container)
  } catch (err: any) {
    logger.warn({ err, pos }, 'Container operation failed')
    throw err
  } finally {
    try {
      container?.close()
    } catch (e) {
      logger.debug({ e, pos }, 'Failed to close container (ignored)')
    }
  }
}

export function isContainerFullError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return /full|no empty slot|inventory full|cannot place/i.test(msg)
}
