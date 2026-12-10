import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, type ShaderMaterial } from 'three'
import { COLORS } from './constants'

const COUNT = 170

/** Small seeded generator, so the sky is the same on every render. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Positions are given in clip space: the stars are a backdrop and ignore the camera.
const SKY = {
  vertexShader: /* glsl */ `
    attribute float aSize;
    attribute float aOpacity;
    uniform float uDpr;
    varying float vOpacity;
    void main() {
      vOpacity = aOpacity;
      gl_Position = vec4(position.xy, 0.999, 1.0);
      gl_PointSize = aSize * uDpr;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying float vOpacity;
    void main() {
      gl_FragColor = vec4(uColor, vOpacity);
      #include <colorspace_fragment>
    }`,
}

/** A sparse, static starfield behind the globe. */
export function Stars() {
  const ref = useRef<ShaderMaterial>(null)
  const sky = useMemo(() => {
    const random = seeded(2020)
    const position = new Float32Array(COUNT * 3)
    const size = new Float32Array(COUNT)
    const opacity = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      position.set([random() * 2 - 1, random() * 2 - 1, 0], i * 3)
      opacity[i] = 0.15 + random() * 0.55
      size[i] = random() < 0.12 ? 1.6 : 1
    }
    return { position, size, opacity }
  }, [])
  const material = useMemo(
    () => ({
      ...SKY,
      uniforms: { uColor: { value: new Color(COLORS.star) }, uDpr: { value: 1 } },
      transparent: true,
      depthWrite: false,
    }),
    [],
  )

  useFrame(({ viewport }) => {
    if (ref.current) ref.current.uniforms.uDpr.value = viewport.dpr
  })

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[sky.position, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sky.size, 1]} />
        <bufferAttribute attach="attributes-aOpacity" args={[sky.opacity, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={ref} args={[material]} />
    </points>
  )
}
