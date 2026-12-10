import { createContext, useCallback, useContext, type RefObject } from 'react'
import { centerPlacement, type Placement } from '../stage'

/** Where the page wants the globe drawn, read every frame. Without it the globe fills its canvas. */
export const PlacementContext = createContext<RefObject<Placement | null> | null>(null)

/** Returns a function giving where the globe is drawn in a canvas of the given size. */
export function usePlacement(): (size: { width: number; height: number }) => Placement {
  const ref = useContext(PlacementContext)
  return useCallback((size) => ref?.current ?? centerPlacement(size), [ref])
}
