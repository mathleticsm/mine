import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

export type Vec3Like = { x: number; y: number; z: number }

const bool = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .transform((v) => v === '1' || v === 'true' || v === 'yes' || v === 'y')

const int = z
  .string()
  .transform((v) => v.trim())
  .refine((v) => /^-?\d+$/.test(v), 'expected integer')
  .transform((v) => parseInt(v, 10))

const vec3String = z
  .string()
  .transform((s) => s.trim())
  .refine((s) => /^-?\d+\s*,\s*-?\d+\s*,\s*-?\d+$/.test(s), 'expected x,y,z')
  .transform((s) => {
    const [x, y, z] = s.split(',').map((v) => parseInt(v.trim(), 10))
    return { x, y, z }
  })

const envSchema = z.object({
  BOT_HOST: z.string().min(1),
  BOT_PORT: z.string().optional().default('25565'),
  BOT_USERNAME: z.string().min(1),
  BOT_PASSWORD: z.string().optional(),
  BOT_AUTH: z.enum(['offline', 'mojang', 'microsoft']).optional().default('offline'),
  BOT_VERSION: z.string().optional(),

  COMMAND_PREFIX: z.string().optional().default('!'),
  COMMAND_ADMINS: z.string().optional().default(''),
  COMMAND_RATE_LIMIT_MS: z.string().optional().default('2000'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).optional().default('info'),

  SCAN_RADIUS: z.string().optional().default('16'),
  FRAME_CONTAINER_SEARCH_RADIUS: z.string().optional().default('3'),
  FRAME_ITEM_METADATA_INDEX: z.string().optional().default('6'),

  ACCEPTABLE_CONTAINERS: z.string().optional().default('chest,trapped_chest,barrel'),
  INCLUDE_SHULKER_BOXES: z.string().optional().default('false'),

  OVERFLOW_CONTAINER_POS: z.string().optional(),
  INPUT_CONTAINER_POS: z.string().optional(),
  PULLSORT_MAX_CYCLES: z.string().optional().default('10'),
  PULLSORT_MAX_ITEMS_PER_CYCLE: z.string().optional().default('512'),
  PULLSORT_MIN_FREE_SLOTS: z.string().optional().default('2'),

  MATCH_METADATA: z.string().optional().default('true'),
  SORT_MAX_ITEMS_PER_PASS: z.string().optional().default('4096'),

  PATHFINDER_ALLOW_DIG: z.string().optional().default('false'),
  PATHFINDER_ALLOW_PLACE: z.string().optional().default('false'),
  PATHFINDER_GOAL_RANGE: z.string().optional().default('2')
})

export type Config = {
  connection: {
    host: string
    port: number
    username: string
    password?: string
    auth: 'offline' | 'mojang' | 'microsoft'
    version?: string
  }
  commands: {
    prefix: string
    admins: string[]
    rateLimitMs: number
  }
  logging: {
    level: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace'
  }
  scan: {
    radius: number
    frameContainerSearchRadius: number
    frameItemMetadataIndex: number
  }
  containers: {
    acceptableBlocks: Set<string>
    includeShulkerBoxes: boolean
    overflowPos?: Vec3Like
    inputPos?: Vec3Like
  }
  sort: {
    matchMetadata: boolean
    maxItemsPerPass: number
  }
  pullsort: {
    maxCycles: number
    maxItemsPerCycle: number
    minFreeSlots: number
  }
  pathfinding: {
    allowDig: boolean
    allowPlace: boolean
    goalRange: number
  }
}

export function loadConfig(): Config {
  const parsed = envSchema.parse(process.env)

  const acceptable = new Set(
    parsed.ACCEPTABLE_CONTAINERS.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  )
  return {
    connection: {
      host: parsed.BOT_HOST,
      port: int.parse(parsed.BOT_PORT),
      username: parsed.BOT_USERNAME,
      password: parsed.BOT_PASSWORD,
      auth: parsed.BOT_AUTH,
      version: parsed.BOT_VERSION
    },
    commands: {
      prefix: parsed.COMMAND_PREFIX,
      admins: parsed.COMMAND_ADMINS.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      rateLimitMs: int.parse(parsed.COMMAND_RATE_LIMIT_MS)
    },
    logging: {
      level: parsed.LOG_LEVEL
    },
    scan: {
      radius: int.parse(parsed.SCAN_RADIUS),
      frameContainerSearchRadius: int.parse(parsed.FRAME_CONTAINER_SEARCH_RADIUS),
      frameItemMetadataIndex: int.parse(parsed.FRAME_ITEM_METADATA_INDEX)
    },
    containers: {
      acceptableBlocks: acceptable,
      includeShulkerBoxes: bool.parse(parsed.INCLUDE_SHULKER_BOXES),
      overflowPos: parsed.OVERFLOW_CONTAINER_POS ? vec3String.parse(parsed.OVERFLOW_CONTAINER_POS) : undefined,
      inputPos: parsed.INPUT_CONTAINER_POS ? vec3String.parse(parsed.INPUT_CONTAINER_POS) : undefined
    },
    sort: {
      matchMetadata: bool.parse(parsed.MATCH_METADATA),
      maxItemsPerPass: int.parse(parsed.SORT_MAX_ITEMS_PER_PASS)
    },
    pullsort: {
      maxCycles: int.parse(parsed.PULLSORT_MAX_CYCLES),
      maxItemsPerCycle: int.parse(parsed.PULLSORT_MAX_ITEMS_PER_CYCLE),
      minFreeSlots: int.parse(parsed.PULLSORT_MIN_FREE_SLOTS)
    },
    pathfinding: {
      allowDig: bool.parse(parsed.PATHFINDER_ALLOW_DIG),
      allowPlace: bool.parse(parsed.PATHFINDER_ALLOW_PLACE),
      goalRange: int.parse(parsed.PATHFINDER_GOAL_RANGE)
    }
  }
}
