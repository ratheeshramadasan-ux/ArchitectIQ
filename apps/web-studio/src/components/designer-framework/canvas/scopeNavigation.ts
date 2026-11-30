export type ScopeBranch =
  | 'TRY'
  | 'CATCH'
  | 'FINALLY'
  | 'BODY'
  | 'ACTION'
  | 'CONDITION'
  | 'COMPENSATION'
  | 'TIMEOUT_HANDLER'
  | 'CLEANUP'
  | 'CASES'
  | 'DEFAULT'
  | string

export interface ViewportState {
  x: number
  y: number
  zoom: number
}

export interface ScopeFocusEntry {
  scopeNodeId: string
  scopeLabel: string
  branch?: ScopeBranch
  previousViewport: ViewportState
}

export interface BoundsBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}
