# Architecture

```mermaid
flowchart TD
  A[Spawn near storage room] --> B[Scan item_frame entities]
  B --> C[Read metadata[FRAME_ITEM_METADATA_INDEX] Slot -> itemType]
  C --> D[Find nearest container block]
  D --> E[Build routes: itemType -> containers]
  E --> F[Command: sort / pullsort]
  F --> G[Pathfind near container]
  G --> H[openContainer + deposit/withdraw]
```

## Modules

- `src/storage/scanFrames.ts` — scans nearby frames and reads the displayed Slot item
- `src/storage/mapFramesToContainers.ts` — deterministic mapping + ambiguity handling
- `src/storage/routes.ts` — builds `itemType -> [destinations...]`
- `src/storage/sort.ts` — best-effort inventory sorting with fallback destinations
- `src/storage/pullsort.ts` — optional input container loop (withdraw → sort → repeat)
- `src/minecraft/movement.ts` — pathfinder integration with non-griefing defaults
- `src/minecraft/containerOps.ts` — safe open/close, storage-section helpers, error classification
- `src/commands/commands.ts` — chat interface, authorization, rate limiting, busy lock
