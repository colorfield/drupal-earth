import { useMemo } from 'react'
import { AdditiveBlending, BackSide, Color } from 'three'
import { COLORS } from './constants'

const OUTER = 1.24

const GLOW = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`,
  // The distance from the globe's center to the line of sight goes from 1 at the limb to OUTER
  // at the edge of the glow; opacity falls linearly between the two.
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying vec3 vNormal;
    varying vec3 vView;
    void main() {
      float c = dot(normalize(vNormal), normalize(vView));
      float distance = ${OUTER.toFixed(2)} * sqrt(max(0.0, 1.0 - c * c));
      float alpha = 0.34 * clamp((${OUTER.toFixed(2)} - distance) / 0.28, 0.0, 1.0);
      gl_FragColor = vec4(uColor, alpha);
      #include <colorspace_fragment>
    }`,
}

/** A soft glow around the limb. */
export function Atmosphere() {
  const material = useMemo(
    () => ({
      ...GLOW,
      uniforms: { uColor: { value: new Color(COLORS.accent) } },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    [],
  )
  return (
    <mesh>
      <sphereGeometry args={[OUTER, 64, 48]} />
      <shaderMaterial args={[material]} />
    </mesh>
  )
}
