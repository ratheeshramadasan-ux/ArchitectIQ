import { useState, useEffect, useCallback } from 'react'
import type { WorkspaceLayoutState, WorkspacePreset, StudioId, AdaptiveMode } from './StudioAdapter'

export const DEFAULT_LAYOUT_STATE: WorkspaceLayoutState = {
  preset: 'DESIGNER',
  explorerOpen: true,
  explorerWidth: 240,
  paletteOpen: true,
  paletteWidth: 260,
  leftDockOpen: true,
  leftDockWidth: 260,
  rightDockOpen: true,
  rightDockWidth: 360,
  bottomDockOpen: false,
  bottomDockHeight: 240,
  activeLeftTab: 'palette',
  explorerExpanded: true,
  paletteExpanded: true,
  explorerHeight: 260,
  activeRightTab: 'properties',
  activeBottomTab: 'console',
  adaptiveMode: 'DEVELOPER',
  snapToGrid: true,
}

export function useUniversalLayout(studioId: StudioId) {
  const storageKey = `architectiq_layout_v43_${studioId}`

  const [layout, setLayout] = useState<WorkspaceLayoutState>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...DEFAULT_LAYOUT_STATE,
          ...parsed,
          explorerOpen: parsed.explorerOpen ?? true,
          explorerWidth: parsed.explorerWidth ?? 240,
          paletteOpen: parsed.paletteOpen ?? true,
          paletteWidth: parsed.paletteWidth ?? 260,
        }
      }
    } catch {
      // Fallback to default
    }
    return DEFAULT_LAYOUT_STATE
  })

  // Persist state changes
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout))
    } catch {
      // Ignore storage errors
    }
  }, [layout, storageKey])

  // Apply layout preset
  const applyPreset = useCallback((preset: WorkspacePreset) => {
    setLayout((prev) => {
      switch (preset) {
        case 'DESIGNER':
          return {
            ...prev,
            preset: 'DESIGNER',
            explorerOpen: true,
            paletteOpen: true,
            leftDockOpen: true,
            rightDockOpen: true,
            bottomDockOpen: false,
          }
        case 'EXECUTION':
          return {
            ...prev,
            preset: 'EXECUTION',
            explorerOpen: false,
            paletteOpen: false,
            leftDockOpen: false,
            rightDockOpen: true,
            bottomDockOpen: true,
            bottomDockHeight: Math.max(prev.bottomDockHeight, 260),
            activeBottomTab: 'trace',
          }
        case 'SPLIT':
          return {
            ...prev,
            preset: 'SPLIT',
            explorerOpen: false,
            paletteOpen: true,
            leftDockOpen: true,
            rightDockOpen: true,
            bottomDockOpen: true,
            bottomDockHeight: 240,
          }
        case 'MINIMAL':
          return {
            ...prev,
            preset: 'MINIMAL',
            explorerOpen: false,
            paletteOpen: false,
            leftDockOpen: false,
            rightDockOpen: false,
            bottomDockOpen: false,
          }
        default:
          return prev
      }
    })
  }, [])

  const toggleExplorerDock = useCallback(() => {
    setLayout((prev) => ({ ...prev, explorerOpen: !prev.explorerOpen }))
  }, [])

  const setExplorerOpen = useCallback((open: boolean) => {
    setLayout((prev) => ({ ...prev, explorerOpen: open }))
  }, [])

  const togglePaletteDock = useCallback(() => {
    setLayout((prev) => ({ ...prev, paletteOpen: !prev.paletteOpen }))
  }, [])

  const setPaletteOpen = useCallback((open: boolean) => {
    setLayout((prev) => ({ ...prev, paletteOpen: open }))
  }, [])

  const toggleLeftDock = useCallback(() => {
    setLayout((prev) => {
      const nextOpen = !(prev.explorerOpen || prev.paletteOpen)
      return {
        ...prev,
        explorerOpen: nextOpen,
        paletteOpen: nextOpen,
        leftDockOpen: nextOpen,
      }
    })
  }, [])

  const toggleRightDock = useCallback(() => {
    setLayout((prev) => ({ ...prev, rightDockOpen: !prev.rightDockOpen }))
  }, [])

  const setRightDockOpen = useCallback((open: boolean) => {
    setLayout((prev) => ({ ...prev, rightDockOpen: open }))
  }, [])

  const toggleBottomDock = useCallback(() => {
    setLayout((prev) => ({ ...prev, bottomDockOpen: !prev.bottomDockOpen }))
  }, [])

  const setBottomDockOpen = useCallback((open: boolean) => {
    setLayout((prev) => ({ ...prev, bottomDockOpen: open }))
  }, [])

  const setExplorerWidth = useCallback((width: number) => {
    const clamped = Math.min(Math.max(width, 180), 450)
    setLayout((prev) => ({ ...prev, explorerWidth: clamped }))
  }, [])

  const setPaletteWidth = useCallback((width: number) => {
    const clamped = Math.min(Math.max(width, 180), 500)
    setLayout((prev) => ({ ...prev, paletteWidth: clamped }))
  }, [])

  const setLeftDockWidth = useCallback((width: number) => {
    const clamped = Math.min(Math.max(width, 200), 600)
    setLayout((prev) => ({ ...prev, leftDockWidth: clamped, paletteWidth: clamped }))
  }, [])

  const setRightDockWidth = useCallback((width: number) => {
    const clamped = Math.min(Math.max(width, 240), 600)
    setLayout((prev) => ({ ...prev, rightDockWidth: clamped }))
  }, [])

  const setBottomDockHeight = useCallback((height: number) => {
    const clamped = Math.min(Math.max(height, 140), 600)
    setLayout((prev) => ({ ...prev, bottomDockHeight: clamped }))
  }, [])

  const setActiveLeftTab = useCallback((tab: 'explorer' | 'palette') => {
    setLayout((prev) => ({ ...prev, activeLeftTab: tab }))
  }, [])

  const setActiveRightTab = useCallback(
    (tab: 'properties' | 'variables' | 'governance' | 'reliability' | 'execution' | 'comments' | 'scope') => {
      setLayout((prev) => ({ ...prev, activeRightTab: tab, rightDockOpen: true }))
    },
    []
  )

  const setActiveBottomTab = useCallback(
    (tab: WorkspaceLayoutState['activeBottomTab']) => {
      setLayout((prev) => ({ ...prev, activeBottomTab: tab, bottomDockOpen: true }))
    },
    []
  )

  const setAdaptiveMode = useCallback((mode: AdaptiveMode) => {
    setLayout((prev) => ({ ...prev, adaptiveMode: mode }))
  }, [])

  const ensurePanelsVisible = useCallback(() => {
    setLayout((prev) => ({
      ...prev,
      paletteOpen: true,
      leftDockOpen: true,
      rightDockOpen: true,
      bottomDockOpen: true,
      bottomDockHeight: Math.max(prev.bottomDockHeight, 220),
    }))
  }, [])

  const toggleSnapToGrid = useCallback(() => {
    setLayout((prev) => ({ ...prev, snapToGrid: !prev.snapToGrid }))
  }, [])

  return {
    layout,
    applyPreset,
    ensurePanelsVisible,
    toggleExplorerDock,
    setExplorerOpen,
    togglePaletteDock,
    setPaletteOpen,
    toggleLeftDock,
    toggleRightDock,
    setRightDockOpen,
    toggleBottomDock,
    setBottomDockOpen,
    setExplorerWidth,
    setPaletteWidth,
    setLeftDockWidth,
    setRightDockWidth,
    setBottomDockHeight,
    setActiveLeftTab,
    setActiveRightTab,
    setActiveBottomTab,
    setAdaptiveMode,
    toggleSnapToGrid,
  }
}
