import pino from 'pino'
import type { Config } from './config'

export function createLogger(config: Pick<Config, 'logging'>) {
  return pino({
    level: config.logging.level,
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    transport:
      process.env.NODE_ENV === 'production'
        ? undefined
        : {
            target: 'pino-pretty',
            options: {
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname'
            }
          }
  })
}
