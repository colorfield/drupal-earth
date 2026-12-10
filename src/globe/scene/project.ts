import { Vector3, type Camera } from 'three'

const ray = new Vector3()
const projected = new Vector3()

/**
 * Whether the globe stands between the camera and a point, both in world space. The test uses a
 * slightly smaller sphere, so a label on the limb stays visible.
 */
export function hidden(point: Vector3, camera: Camera): boolean {
  ray.copy(point).sub(camera.position)
  const a = ray.dot(ray)
  const b = 2 * camera.position.dot(ray)
  const c = camera.position.dot(camera.position) - 0.9
  const discriminant = b * b - 4 * a * c
  if (discriminant <= 0) return false
  const t = (-b - Math.sqrt(discriminant)) / (2 * a)
  return t > 0 && t < 1
}

/**
 * Moves a DOM element to where a world point appears on the canvas, and fades it out when the
 * point is behind the globe. Returns the horizontal position in pixels when the element is shown.
 */
export function anchor(
  element: HTMLElement | null,
  point: Vector3,
  camera: Camera,
  size: { width: number; height: number },
  show = true,
): number | undefined {
  if (!element) return undefined
  if (!show || hidden(point, camera)) {
    element.style.opacity = '0'
    return undefined
  }
  projected.copy(point).project(camera)
  const x = (projected.x * 0.5 + 0.5) * size.width
  const y = (-projected.y * 0.5 + 0.5) * size.height
  element.style.opacity = '1'
  element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  return x
}
