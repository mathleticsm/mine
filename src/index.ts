import mineflayer from 'mineflayer'
import { loadConfig } from './config'
import { createLogger } from './logger'
import { installPathfinder } from './minecraft/movement'
import { TaskLock } from './core/taskLock'
import { installCommands } from './commands/commands'
import { buildStorageIndex, type StorageIndex } from './storage/indexBuilder'

async function main() {
  const config = loadConfig()
  const logger = createLogger(config)

  if (config.commands.admins.length === 0) {
    logger.warn('COMMAND_ADMINS is empty. No one can control the bot (safe default).')
  }

  const lock = new TaskLock()
  const indexRef: { current: StorageIndex | null } = { current: null }

  const bot = mineflayer.createBot({
    host: config.connection.host,
    port: config.connection.port,
    username: config.connection.username,
    password: config.connection.password,
    auth: config.connection.auth,
    version: config.connection.version
  })

  bot.on('login', () => logger.info('Logged in'))

  bot.on('spawn', async () => {
    logger.info({ version: bot.version }, 'Spawned')

    // Movement plugin
    installPathfinder(bot, config, logger)

    // Best-effort initial index (you can always run !rescan later).
    try {
      const index = await buildStorageIndex({ bot, config, logger })
      indexRef.current = index
      logger.info(
        {
          framesSeen: index.framesSeen,
          labeledContainers: index.labeledContainers,
          routes: index.routes.size
        },
        'Initial storage index built'
      )
    } catch (err) {
      logger.warn(
        { err },
        'Initial storage index build failed (move near storage room and run !rescan)'
      )
    }
  })

  bot.on('kicked', (reason) => logger.warn({ reason }, 'Kicked'))
  bot.on('error', (err) => logger.error({ err }, 'Bot error'))
  bot.on('end', () => logger.warn('Connection ended'))

  installCommands({ bot, config, logger, lock, indexRef })
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err)
  process.exit(1)
})
