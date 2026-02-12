import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import { pathfinder, Movements, goals } from 'mineflayer-pathfinder'
import type { Config, Vec3Like } from '../config'

const { GoalNear } = goals

export function installPathfinder(bot: Bot, config: Pick<Config, 'pathfinding'>, logger: Logger) {
  bot.loadPlugin(pathfinder)

  bot.once('spawn', () => {
    const mcData = require('minecraft-data')(bot.version)
    const movements = new Movements(bot, mcData)

    movements.canDig = config.pathfinding.allowDig
    // Some versions use canPlaceBlocks; others use allowPlace. We set both defensively.
    ;(movements as any).canPlaceBlocks = config.pathfinding.allowPlace
    ;(movements as any).allowPlace = config.pathfinding.allowPlace

    // Non-griefing defaults: no scaffolding blocks.
    ;(movements as any).scafoldingBlocks = []

    bot.pathfinder.setMovements(movements)
    logger.info(
      {
        allowDig: config.pathfinding.allowDig,
        allowPlace: config.pathfinding.allowPlace
      },
      'Pathfinder movements configured'
    )
  })
}

export async function gotoNear(bot: Bot, pos: Vec3Like, range: number) {
  // GoalNear uses (x, y, z, range)
  await bot.pathfinder.goto(new GoalNear(pos.x, pos.y, pos.z, range))
}
