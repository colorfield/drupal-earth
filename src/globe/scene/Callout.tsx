import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { Vector3, type Group } from 'three'
import type { CountryStat } from '../../data/types'
import { columnHeight, latLonToVec3 } from '../math'
import { usePlacement } from './placement'
import { anchor } from './project'

/** Room the label needs beside its anchor, in pixels. */
const LABEL_WIDTH = 170
const head = new Vector3()

/** Keeps the label of the selected country, a DOM element, attached to the head of its column. */
export function Callout({
  country,
  max,
  labelRef,
}: {
  country: CountryStat | undefined
  /** Contributors of the country with the most. */
  max: number
  labelRef: RefObject<HTMLDivElement | null>
}) {
  const origin = useRef<Group>(null)
  const place = usePlacement()

  useFrame(({ camera, size }) => {
    const label = labelRef.current
    if (!label || !origin.current) return
    if (!country) {
      label.style.opacity = '0'
      return
    }
    origin.current.updateWorldMatrix(true, false)
    head
      .set(...latLonToVec3(country.lat, country.lon, 1 + columnHeight(country.contributors, max)))
      .applyMatrix4(origin.current.matrixWorld)
    const x = anchor(label, head, camera, size)
    if (x === undefined) return
    // The label points away from the globe's center, unless that would push it off the canvas.
    const right = x > place(size).x ? x + LABEL_WIDTH < size.width : x - LABEL_WIDTH < 0
    label.dataset.side = right ? 'right' : 'left'
  })

  return <group ref={origin} />
}
