import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import type { Config } from '../config'
import type { Routes } from './types'
import { isContainerFullError, withOpenedContainer } from '../minecraft/containerOps'

type ItemStack = {
  type: number
  metadata: number
  count: number
}

/** Deterministically group inventory items by type (+metadata if enabled). */
function getInventoryGroups(bot: Bot, matchMetadata: boolean): ItemStack[] {
  const items = bot.inventory.items()
  const map = new Map<string, ItemStack>()

  for (const it of items) {
    const type = it.type
    const metadata = matchMetadata ? it.metadata : 0
    const key = `${type}:${metadata}`
    const existing = map.get(key)
    if (existing) existing.count += it.count
    else map.set(key, { type, metadata, count: it.count })
  }

  const stacks = Array.from(map.values())
  stacks.sort((a, b) => {
    if (a.type !== b.type) return a.type - b.type
    return a.metadata - b.metadata
  })
  return stacks
}

export async function sortInventoryOnce(opts: {
  bot: Bot
  routes: Routes
  config: Pick<Config, 'sort' | 'containers' | 'pathfinding'>
  logger: Logger
}): Promise<{ moved: number; leftover: number }> {
  const { bot, routes, config, logger } = opts

  const stacks = getInventoryGroups(bot, config.sort.matchMetadata)
  let moved = 0
  let processed = 0
  let leftover = 0

  for (const stack of stacks) {
    if (processed >= config.sort.maxItemsPerPass) break
    processed += stack.count

    const destinations = routes.get(stack.type) ?? []
    const overflowPos = config.containers.overflowPos

    if (destinations.length === 0 && !overflowPos) {
      leftover += stack.count
      continue
    }

    const metadataArg = config.sort.matchMetadata ? stack.metadata : null

    let remaining = stack.count
    let deposited = false

    // Try labeled destinations first.
    for (const dest of destinations) {
      if (remaining <= 0) break
      try {
        await withOpenedContainer({
          bot,
          pos: dest.container.pos,
          goalRange: config.pathfinding.goalRange,
          logger,
          fn: async (container) => {
            await container.deposit(stack.type, metadataArg, remaining)
          }
        })
        moved += remaining
        remaining = 0
        deposited = true
      } catch (err) {
        if (isContainerFullError(err)) {
          logger.info(
            { itemType: stack.type, dest: dest.container.pos },
            'Destination full; trying next destination'
          )
          continue
        }
        logger.error({ err, itemType: stack.type, dest: dest.container.pos }, 'Deposit failed')
        // Stop early on unexpected errors to avoid thrashing.
        break
      }
    }

    // Overflow fallback.
    if (remaining > 0 && overflowPos) {
      try {
        await withOpenedContainer({
          bot,
          pos: overflowPos,
          goalRange: config.pathfinding.goalRange,
          logger,
          fn: async (container) => {
            await container.deposit(stack.type, metadataArg, remaining)
          }
        })
        moved += remaining
        remaining = 0
        deposited = true
      } catch (err) {
        logger.warn({ err, itemType: stack.type, overflowPos }, 'Overflow deposit failed')
      }
    }

    if (!deposited || remaining > 0) leftover += remaining
  }

  return { moved, leftover }
}
