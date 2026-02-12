# Mineflayer Multi‑Chest Sorter (Item Frame Labels)

A production‑quality Mineflayer bot that:

1. **Scans** nearby `item_frame` / `glow_item_frame` entities
2. Reads the displayed item (label)
3. **Maps each frame to a nearby container block** (nearest acceptable container)
4. Builds a routing table `itemType -> [containers...]`
5. Executes sorting via chat commands: `!rescan`, `!labels`, `!sort`, `!pullsort`

## Quick start

### Requirements
- Node.js **>= 18**
- A Minecraft server the bot can join

### Install
```bash
npm install
cp .env.example .env
# edit .env
npm run dev
```

### Run (prod)
```bash
npm run build
npm start
```

## Commands

> Command prefix is configurable (default `!`).

- `!rescan`  
  `Rescan complete: framesSeen=<n>, labeledContainers=<n>, routes=<n>.`

- `!labels`  
  `Routes=<n>. Example labels: <item1>, <item2>, ...`

- `!sort`  
  `Sort pass complete. moved=<nItems> leftover=<nItems>.`

- `!pullsort` *(requires `INPUT_CONTAINER_POS`)*  
  `Pull+sort complete. cycles=<n> moved=<nItems> leftover=<nItems>.`

### Authorization (important)
Only usernames listed in `COMMAND_ADMINS` can control the bot.  
**Safe default:** if `COMMAND_ADMINS` is empty, nobody can control it.

## Configuration (.env)

See `.env.example` for defaults and inline comments.

### Connection
- `BOT_HOST` (string, required)
- `BOT_PORT` (int, default `25565`)
- `BOT_USERNAME` (string, required)
- `BOT_PASSWORD` (string, optional)
- `BOT_AUTH` (`offline|mojang|microsoft`, default `offline`)
- `BOT_VERSION` (string, optional)

### Scanning
- `SCAN_RADIUS` (int, default `16`)
- `FRAME_CONTAINER_SEARCH_RADIUS` (int, default `3`)
- `FRAME_ITEM_METADATA_INDEX` (int, default `6`)  
  Protocol default for Item Frame “displayed item” metadata index.

### Containers
- `ACCEPTABLE_CONTAINERS` (csv, default `chest,trapped_chest,barrel`)
- `INCLUDE_SHULKER_BOXES` (bool, default `false`)
- `OVERFLOW_CONTAINER_POS` (`x,y,z`, optional)
- `INPUT_CONTAINER_POS` (`x,y,z`, optional)

### Sorting / pullsort caps
- `MATCH_METADATA` (bool, default `true`)
- `SORT_MAX_ITEMS_PER_PASS` (int, default `4096`)
- `PULLSORT_MAX_CYCLES` (int, default `10`)
- `PULLSORT_MAX_ITEMS_PER_CYCLE` (int, default `512`)
- `PULLSORT_MIN_FREE_SLOTS` (int, default `2`)

### Pathfinder safety
- `PATHFINDER_ALLOW_DIG` (bool, default `false`)
- `PATHFINDER_ALLOW_PLACE` (bool, default `false`)
- `PATHFINDER_GOAL_RANGE` (int, default `2`)

## How mapping works

For each labeled item frame, the bot searches for the **nearest acceptable container** within
`FRAME_CONTAINER_SEARCH_RADIUS`.

Determinism & conflicts:
- If two containers are **equidistant** to a frame, the bot logs a warning and **skips** that frame.
- If multiple frames label the same item type and map to different containers, the route list is ordered
  by **nearest first** (frame→container distance).
- If the same container is labeled multiple times for an item type, it is de‑duplicated.

## Non‑griefing behavior

By default:
- No digging
- No placing blocks
- No scaffolding

Enable explicitly with `PATHFINDER_ALLOW_DIG=true` / `PATHFINDER_ALLOW_PLACE=true`.

## Tests

Unit tests cover:
- ambiguity handling + container acceptance rules
- routing table ordering and overflow behavior

```bash
npm test
```

## CI

GitHub Actions runs lint + typecheck + unit tests on Node **18 / 20 / 22**.

## Known limitations

- Item frames are treated as **pre‑placed labels** (the bot does not place them).
- Entity metadata formats can vary slightly by protocol version; the bot is defensive, but if labels
  are not detected, try adjusting `FRAME_ITEM_METADATA_INDEX` or upgrading Mineflayer/Node.

## Troubleshooting

- **No labels found**: bot isn’t near loaded chunks / scan radius too small / frames empty → move closer and `!rescan`.
- **Wrong container chosen**: radius too large or layout ambiguous → reduce `FRAME_CONTAINER_SEARCH_RADIUS` or move frames.
- **Open container timeouts**: pathfinding not reaching interaction range → increase `PATHFINDER_GOAL_RANGE`, ensure clear access.
- **New server version fails**: upgrade Node (often 22) and Mineflayer, and verify compatibility.

## Sources consulted (required order)

1. **github.com (primary)**: PrismarineJS Mineflayer + mineflayer‑pathfinder + prismarine‑windows repositories (README/API, issues, examples).
2. **github.io (secondary)**: PrismarineJS GitHub Pages docs + wiki.vg mirrors for protocol/entity metadata.
