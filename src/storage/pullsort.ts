import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import type { Config } from '../config'
import { getStorageSectionItems, withOpenedContainer } from '../minecraft/containerOps'
import { sortInventoryOnce } from './sort'
import type { Routes } from './types'

function countFreeInventorySlots(bot: Bot): number {
  const inv = bot.inventory
  if (typeof (inv as any).emptySlotCount === 'function') return (inv as any).emptySlotCount()
  const slots: Array<any> = (inv as any).slots ?? []
  // Heuristic: count nulls across full inventory slots array.
  return slots.filter((s) => !s).length
}

export async function pullSort(opts: {
  bot: Bot
  routes: Routes
  config: Pick<Config, 'pullsort' | 'containers' | 'sort' | 'pathfinding'>
  logger: Logger
}): Promise<{ cycles: number; moved: number; leftover: number }> {
  const { bot, routes, config, logger } = opts
  const inputPos = config.containers.inputPos
  if (!inputPos) throw new Error('INPUT_CONTAINER_POS not configured')

  let cycles = 0
  let movedTotal = 0
  let leftover = 0

  for (let i = 0; i < config.pullsort.maxCycles; i++) {
    const freeSlotsBefore = countFreeInventorySlots(bot)
    if (freeSlotsBefore <= config.pullsort.minFreeSlots) {
      // Inventory already too full; sort before pulling more.
      const sortRes = await sortInventoryOnce({ bot, routes, config, logger })
      movedTotal += sortRes.moved
      leftover = sortRes.leftover
    }

    let withdrawn = 0

    await withOpenedContainer({
      bot,
      pos: inputPos,
      goalRange: config.pathfinding.goalRange,
      logger,
      fn: async (container) => {
        const items = getStorageSectionItems(container)
        for (const it of items) {
          if (!it) continue
          const freeSlots = countFreeInventorySlots(bot)
          if (freeSlots <= config.pullsort.minFreeSlots) break
          if (withdrawn >= config.pullsort.maxItemsPerCycle) break

          const remainingAllowance = config.pullsort.maxItemsPerCycle - withdrawn
          const toTake = Math.min(it.count, remainingAllowance)

          try {
            await container.withdraw(it.type, config.sort.matchMetadata ? it.metadata : null, toTake)
            withdrawn += toTake
          } catch (err) {
            logger.warn({ err, itemType: it.type, toTake }, 'Withdraw failed (skipping stack)')
          }
        }
      }
    })

    if (withdrawn === 0) break

    cycles += 1

    const sortRes = await sortInventoryOnce({ bot, routes, config, logger })
    movedTotal += sortRes.moved
    leftover = sortRes.leftover
  }

  return { cycles, moved: movedTotal, leftover }
}
