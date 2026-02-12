import type { Bot } from 'mineflayer'
import type { Logger } from 'pino'
import type { Config } from '../config'
import { TaskLock } from '../core/taskLock'
import { buildStorageIndex, type StorageIndex } from '../storage/indexBuilder'
import { sortInventoryOnce } from '../storage/sort'
import { pullSort } from '../storage/pullsort'

export type IndexRef = { current: StorageIndex | null }

function isAuthorized(username: string, admins: string[]): boolean {
  if (!username) return false
  return admins.includes(username)
}

function truncateList(items: string[], max = 10): string {
  if (items.length <= max) return items.join(', ')
  return items.slice(0, max).join(', ') + `, …(+${items.length - max})`
}

export function installCommands(opts: {
  bot: Bot
  config: Config
  logger: Logger
  lock: TaskLock
  indexRef: IndexRef
}) {
  const { bot, config, logger, lock, indexRef } = opts
  const lastCmdByUser = new Map<string, number>()

  bot.on('chat', async (username, message) => {
    // Don't react to self.
    if (username === bot.username) return
    if (!message.startsWith(config.commands.prefix)) return

    if (!isAuthorized(username, config.commands.admins)) return

    const now = Date.now()
    const last = lastCmdByUser.get(username) ?? 0
    if (now - last < config.commands.rateLimitMs) return
    lastCmdByUser.set(username, now)

    const [cmdRaw] = message.slice(config.commands.prefix.length).trim().split(/\s+/)
    const cmd = (cmdRaw ?? '').toLowerCase()

    const run = lock.tryRun(cmd || 'command', async () => {
      try {
        if (cmd === 'rescan') {
          const index = await buildStorageIndex({ bot, config, logger })
          indexRef.current = index
          bot.chat(
            `Rescan complete: framesSeen=${index.framesSeen}, labeledContainers=${index.labeledContainers}, routes=${index.routes.size}.`
          )
          return
        }

        if (cmd === 'labels') {
          const index = indexRef.current
          if (!index) {
            bot.chat('No routes loaded. Run !rescan first.')
            return
          }
          const exampleNames = Array.from(index.itemNames.values()).sort()
          bot.chat(`Routes=${index.routes.size}. Example labels: ${truncateList(exampleNames, 12)}.`)
          return
        }

        if (cmd === 'sort') {
          const index = indexRef.current
          if (!index) {
            bot.chat('No routes loaded. Run !rescan first.')
            return
          }
          const res = await sortInventoryOnce({ bot, routes: index.routes, config, logger })
          bot.chat(`Sort pass complete. moved=${res.moved} leftover=${res.leftover}.`)
          return
        }

        if (cmd === 'pullsort') {
          const index = indexRef.current
          if (!index) {
            bot.chat('No routes loaded. Run !rescan first.')
            return
          }
          const res = await pullSort({ bot, routes: index.routes, config, logger })
          bot.chat(`Pull+sort complete. cycles=${res.cycles} moved=${res.moved} leftover=${res.leftover}.`)
          return
        }

        // Unknown command: keep quiet to avoid spam.
      } catch (err: any) {
        logger.error({ err, cmd }, 'Command failed')
        bot.chat(`${cmd}: failed (${err?.message ?? String(err)})`)
      }
    })

    if (!run) {
      bot.chat(`Busy (${lock.taskName ?? 'task'}). Try again.`)
    }
  })
}
