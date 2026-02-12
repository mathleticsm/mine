import type { Vec3Like } from '../config'

export type FrameLabel = {
  entityId: number
  pos: Vec3Like
  entityName: 'item_frame' | 'glow_item_frame'
  itemType: number
  itemName?: string
}

export type ContainerBlock = {
  pos: Vec3Like
  blockName: string
}

export type FrameMapping = {
  frame: FrameLabel
  container: ContainerBlock
  distanceSq: number
}

export type ContainerLabels = {
  container: ContainerBlock
  itemTypes: Set<number>
}

export type RouteEntry = {
  container: ContainerBlock
  distanceSq: number
}

export type Routes = Map<number, RouteEntry[]>

export type ScanResult = {
  framesSeen: number
  mappings: FrameMapping[]
  ambiguousFrames: number
  unmappedFrames: number
}
