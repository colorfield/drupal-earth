/** Vertical field of view of the camera, in degrees. */
export const FOV = 30
/** Diameter of the globe over the shorter side of the canvas. */
export const FILL = 0.78

/** Radius of the globe on screen, in CSS pixels. */
export const radiusPx = (size: { width: number; height: number }) =>
  (FILL / 2) * Math.min(size.width, size.height)

/** Scene colors. WebGL cannot read the CSS custom properties, so these mirror `styles/tokens.css`. */
export const COLORS = {
  accent: '#4fb4ff',
  select: '#ffb454',
  dot: 'rgb(124, 200, 255)',
  head: '#eaf6ff',
  star: '#cfe6ff',
  lit: '#0a1b33',
  dark: '#02050b',
}
