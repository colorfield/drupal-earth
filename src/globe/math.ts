/** Geometry of the globe: a unit sphere with y up, where latitude 0, longitude 0 faces +z. */

export type Vec3 = [number, number, number]

export const DEG = Math.PI / 180

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function latLonToVec3(lat: number, lon: number, radius = 1): Vec3 {
  const phi = lat * DEG
  const lambda = lon * DEG
  return [
    radius * Math.cos(phi) * Math.sin(lambda),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lambda),
  ]
}

/** Height of a country's column above the surface, in sphere radii. */
export function columnHeight(n: number, max: number): number {
  return 0.015 + 0.3 * Math.sqrt(n / max)
}

/** Points of the great-circle arc from a to b, lifted above the surface in its middle. */
export function arcPoints(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
  segments = 96,
  lift = 0.2,
): Vec3[] {
  const from = latLonToVec3(a.lat, a.lon)
  const to = latLonToVec3(b.lat, b.lon)
  const omega = Math.acos(clamp(from[0] * to[0] + from[1] * to[1] + from[2] * to[2], -1, 1))
  const sin = Math.sin(omega)
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments
    const [wa, wb] = sin < 1e-9 ? [1 - t, t] : [Math.sin((1 - t) * omega) / sin, Math.sin(t * omega) / sin]
    const radius = 1 + lift * Math.sin(Math.PI * t)
    return [0, 1, 2].map((k) => (wa * from[k] + wb * to[k]) * radius) as Vec3
  })
}

/** How far above the center of the view a selected country sits, so its column is seen from the side. */
const SELECTION_OFFSET = 26
const MAX_PITCH = 50

/**
 * Rotation of the globe that brings a place to the front. Yaw turns about the vertical axis,
 * pitch then tips the north toward the viewer. Both in radians.
 */
export function rotationFor(lat: number, lon: number): { yaw: number; pitch: number } {
  return { yaw: -lon * DEG, pitch: clamp(lat - SELECTION_OFFSET, -MAX_PITCH, MAX_PITCH) * DEG }
}

/** Signed difference from one angle to another, the short way round, in (-PI, PI]. */
export function shortestAngle(from: number, to: number): number {
  const turn = 2 * Math.PI
  const d = (((to - from) % turn) + turn) % turn
  return d > Math.PI ? d - turn : d
}

/** Latitude and longitude, in degrees, at the center of the view for a given rotation. */
export function facing(yaw: number, pitch: number): { lat: number; lon: number } {
  const lon = ((((-yaw / DEG + 180) % 360) + 360) % 360) - 180
  return { lat: pitch / DEG, lon }
}

export function vec3ToLatLon(v: Vec3): { lat: number; lon: number } {
  const radius = Math.hypot(...v)
  return { lat: Math.asin(v[1] / radius) / DEG, lon: Math.atan2(v[0], v[2]) / DEG }
}

/** How far above the center of the view the middle of the arc sits, so the arc is seen bowing. */
const ARC_OFFSET = 34
const ARC_MAX_PITCH = 55

/** Rotation of the globe that shows the arc between two places. */
export function arcRotation(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): { yaw: number; pitch: number } {
  const middle = vec3ToLatLon(arcPoints(a, b, 2, 0)[1])
  return {
    yaw: -middle.lon * DEG,
    pitch: clamp(middle.lat - ARC_OFFSET, -ARC_MAX_PITCH, ARC_MAX_PITCH) * DEG,
  }
}
