import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import type { Config } from '../config'
import { scanLabeledFrames } from './scanFrames'
import { dedupeContainers, mapFramesToContainers } from './mapFramesToContainers'
import { buildRoutes } from './routes'
import type { Routes } from './types'

export type StorageIndex = {
  framesSeen: number
  labeledContainers: number
  routes: Routes
  // itemType -> human-friendly name (best-effort)
  itemNames: Map<number, string>
}

export async function buildStorageIndex(opts: {
  bot: Bot
  config: Pick<Config, 'scan' | 'containers'>
  logger: Logger
}): Promise<StorageIndex> {
  const { bot, config, logger } = opts

  const center = bot.entity.position
  const { framesSeen, labels } = scanLabeledFrames({
    bot,
    center: { x: Math.floor(center.x), y: Math.floor(center.y), z: Math.floor(center.z) },
    radius: config.scan.radius,
    frameItemMetadataIndex: config.scan.frameItemMetadataIndex,
    logger
  })

  const scanResult = mapFramesToContainers({
    bot,
    frames: labels,
    config,
    logger
  })

  const containers = dedupeContainers(scanResult.mappings)
  const routes = buildRoutes(scanResult.mappings)

  const itemNames = new Map<number, string>()
  for (const f of labels) {
    if (f.itemName) itemNames.set(f.itemType, f.itemName)
  }

  return {
    framesSeen,
    labeledContainers: containers.size,
    routes,
    itemNames
  }
}
