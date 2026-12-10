import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import {
  AdditiveBlending,
  Color,
  Matrix4,
  Quaternion,
  Vector3,
  type InstancedMesh,
  type ShaderMaterial,
} from 'three'
import type { CountryStat } from '../../data/types'
import { activeSelection, useStore } from '../../state/store'
import { columnHeight, latLonToVec3 } from '../math'
import { COLORS } from './constants'

const RADIUS = 0.0042
const HIT_RADIUS = 0.028
/** A click that travelled further than this, in pixels, was a drag. */
const CLICK_SLOP = 4

const BAR = {
  vertexShader: /* glsl */ `
    attribute float aActive;
    varying float vAlong;
    varying float vActive;
    void main() {
      vAlong = position.y + 0.5;
      vActive = aActive;
      vec3 p = position;
      p.xz *= mix(1.0, 1.8, aActive);
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform vec3 uSelect;
    varying float vAlong;
    varying float vActive;
    void main() {
      gl_FragColor = vec4(mix(uColor, uSelect, vActive), mix(0.2, 0.95, vAlong));
      #include <colorspace_fragment>
    }`,
}

const HEAD = {
  vertexShader: /* glsl */ `
    attribute float aActive;
    uniform float uDpr;
    varying float vActive;
    void main() {
      vActive = aActive;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = mix(9.0, 16.0, aActive) * uDpr;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform vec3 uGlow;
    uniform vec3 uSelect;
    varying float vActive;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0;
      float core = smoothstep(0.42, 0.28, d);
      float glow = pow(max(0.0, 1.0 - d), 2.0) * 0.55;
      vec3 color = mix(mix(uGlow, uColor, core), uSelect, vActive);
      gl_FragColor = vec4(color, max(core, glow));
      #include <colorspace_fragment>
    }`,
}

/**
 * One column per country, rising from the surface, with a glowing head. A column is amber and
 * thicker when its country, or its continent, is the active selection.
 */
export function Columns({
  countries,
  interactive,
  pointingRef,
}: {
  countries: CountryStat[]
  interactive: boolean
  /** Code of the country whose column is under the pointer. */
  pointingRef: RefObject<string | null>
}) {
  const bars = useRef<InstancedMesh>(null)
  const hits = useRef<InstancedMesh>(null)
  const heads = useRef<ShaderMaterial>(null)
  const hover = useStore((state) => state.hover)
  const pinned = useStore((state) => state.pinned)
  const setHover = useStore((state) => state.setHover)
  const togglePin = useStore((state) => state.togglePin)

  const heights = useMemo(() => {
    const max = Math.max(1, ...countries.map((country) => country.contributors))
    return countries.map((country) => columnHeight(country.contributors, max))
  }, [countries])
  const headPositions = useMemo(() => {
    const out = new Float32Array(countries.length * 3)
    countries.forEach((country, i) => out.set(latLonToVec3(country.lat, country.lon, 1 + heights[i]), i * 3))
    return out
  }, [countries, heights])
  const active = useMemo(() => {
    const selection = interactive ? activeSelection({ hover, pinned }) : null
    return Float32Array.from(countries, (country) =>
      selection &&
      (selection.kind === 'country' ? selection.code === country.code : selection.name === country.region)
        ? 1
        : 0,
    )
  }, [countries, interactive, hover, pinned])

  const bar = useMemo(
    () => ({
      ...BAR,
      uniforms: { uColor: { value: new Color(COLORS.accent) }, uSelect: { value: new Color(COLORS.select) } },
      transparent: true,
      depthWrite: false,
    }),
    [],
  )
  const head = useMemo(
    () => ({
      ...HEAD,
      uniforms: {
        uColor: { value: new Color(COLORS.head) },
        uGlow: { value: new Color(COLORS.accent) },
        uSelect: { value: new Color(COLORS.select) },
        uDpr: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
    [],
  )

  useLayoutEffect(() => {
    const matrix = new Matrix4()
    const turn = new Quaternion()
    const up = new Vector3(0, 1, 0)
    const normal = new Vector3()
    const center = new Vector3()
    const scale = new Vector3()
    countries.forEach((country, i) => {
      normal.set(...latLonToVec3(country.lat, country.lon))
      turn.setFromUnitVectors(up, normal)
      const height = heights[i]
      center.copy(normal).multiplyScalar(1 + height / 2)
      bars.current?.setMatrixAt(i, matrix.compose(center, turn, scale.set(1, height, 1)))
      const reach = height + 0.04
      center.copy(normal).multiplyScalar(1 + reach / 2)
      hits.current?.setMatrixAt(i, matrix.compose(center, turn, scale.set(1, reach, 1)))
    })
    for (const mesh of [bars.current, hits.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
    // The hit mesh is a new object each time the globe becomes interactive again.
  }, [countries, heights, interactive])

  // The hit mesh leaves without a pointer-out when the globe moves aside: release what it pointed at.
  useEffect(() => {
    if (!interactive) return
    return () => {
      const code = pointingRef.current
      if (!code) return
      pointingRef.current = null
      const { hover, setHover } = useStore.getState()
      if (hover?.kind === 'country' && hover.code === code) setHover(null)
    }
  }, [interactive, pointingRef])

  useFrame(({ viewport }) => {
    if (heads.current) heads.current.uniforms.uDpr.value = viewport.dpr
  })

  const codeOf = (event: ThreeEvent<MouseEvent>) =>
    event.instanceId === undefined ? undefined : countries[event.instanceId]?.code

  const over = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    const code = codeOf(event)
    if (!code) return
    pointingRef.current = code
    setHover({ kind: 'country', code })
  }
  const out = (event: ThreeEvent<PointerEvent>) => {
    if (pointingRef.current !== codeOf(event)) return
    pointingRef.current = null
    setHover(null)
  }
  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    const code = codeOf(event)
    if (code && event.delta <= CLICK_SLOP) togglePin(code)
  }

  return (
    <>
      <instancedMesh
        key={`bars-${countries.length}`}
        ref={bars}
        args={[undefined, undefined, countries.length]}
      >
        <cylinderGeometry args={[RADIUS, RADIUS, 1, 6, 1, true]}>
          <instancedBufferAttribute attach="attributes-aActive" args={[active, 1]} />
        </cylinderGeometry>
        <shaderMaterial args={[bar]} />
      </instancedMesh>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[headPositions, 3]} />
          <bufferAttribute attach="attributes-aActive" args={[active, 1]} />
        </bufferGeometry>
        <shaderMaterial ref={heads} args={[head]} />
      </points>
      {interactive && (
        <instancedMesh
          key={`hits-${countries.length}`}
          ref={hits}
          args={[undefined, undefined, countries.length]}
          onPointerOver={over}
          onPointerOut={out}
          onClick={click}
        >
          {/* Closed at both ends: a column that points at the viewer is hit on its cap. */}
          <cylinderGeometry args={[HIT_RADIUS, HIT_RADIUS, 1, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </instancedMesh>
      )}
    </>
  )
}
