import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type ShaderMaterial } from 'three'
import dots from '../land-dots.json'
import { latLonToVec3 } from '../math'
import { COLORS } from './constants'
import { usePlacement } from './placement'

function landPositions(): Float32Array {
  const out = new Float32Array((dots.length / 2) * 3)
  for (let i = 0; i < dots.length; i += 2) out.set(latLonToVec3(dots[i + 1], dots[i]), (i / 2) * 3)
  return out
}

/** Meridians and parallels every 30 degrees, as line segments. */
function graticulePositions(): Float32Array {
  const STEP = 3
  const out: number[] = []
  const segment = (lat1: number, lon1: number, lat2: number, lon2: number) =>
    out.push(...latLonToVec3(lat1, lon1, 1.001), ...latLonToVec3(lat2, lon2, 1.001))
  for (let lon = -180; lon < 180; lon += 30)
    for (let lat = -90; lat < 90; lat += STEP) segment(lat, lon, lat + STEP, lon)
  for (let lat = -60; lat <= 60; lat += 30)
    for (let lon = -180; lon < 180; lon += STEP) segment(lat, lon, lat, lon + STEP)
  return new Float32Array(out)
}

const SPHERE = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uLit;
    uniform vec3 uDark;
    varying vec3 vNormal;
    void main() {
      float light = dot(normalize(vNormal), normalize(vec3(-0.3, 0.35, 0.88)));
      gl_FragColor = vec4(mix(uDark, uLit, smoothstep(0.15, 1.0, light)), 1.0);
      #include <colorspace_fragment>
    }`,
}

const LAND = {
  vertexShader: /* glsl */ `
    uniform float uSize;
    varying float vFacing;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vFacing = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
      gl_Position = projectionMatrix * mv;
      gl_PointSize = uSize;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying float vFacing;
    void main() {
      if (vFacing <= 0.0) discard;
      gl_FragColor = vec4(uColor, 0.16 + 0.72 * vFacing);
      #include <colorspace_fragment>
    }`,
}

/**
 * The planet: a dark sphere that hides the far side, land as a matrix of points that get
 * brighter toward the viewer, and a faint graticule.
 */
export function Earth({ blocking }: { blocking: boolean }) {
  const land = useRef<ShaderMaterial>(null)
  const sphere = useMemo(
    () => ({
      ...SPHERE,
      uniforms: { uLit: { value: new Color(COLORS.lit) }, uDark: { value: new Color(COLORS.dark) } },
    }),
    [],
  )
  const points = useMemo(
    () => ({
      ...LAND,
      uniforms: { uColor: { value: new Color(COLORS.dot) }, uSize: { value: 2 } },
      transparent: true,
      depthWrite: false,
    }),
    [],
  )
  const positions = useMemo(() => ({ land: landPositions(), graticule: graticulePositions() }), [])
  const place = usePlacement()

  useFrame(({ size, viewport }) => {
    if (land.current)
      land.current.uniforms.uSize.value = Math.max(1.15, place(size).radius / 230) * viewport.dpr
  })

  // The sphere takes the pointer events that reach it, so columns on the far side stay out of reach.
  const stop = blocking ? (event: ThreeEvent<MouseEvent>) => event.stopPropagation() : undefined

  return (
    <>
      <mesh onPointerOver={stop} onClick={stop}>
        <sphereGeometry args={[0.995, 64, 48]} />
        <shaderMaterial args={[sphere]} />
      </mesh>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions.graticule, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={COLORS.accent} transparent opacity={0.09} depthWrite={false} />
      </lineSegments>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions.land, 3]} />
        </bufferGeometry>
        <shaderMaterial ref={land} args={[points]} />
      </points>
    </>
  )
}
