/**
 * Writes src/globe/land-dots.json: the points the globe draws for land, as a flat list of
 * [lon, lat, lon, lat, ...]. Points are spread evenly over the sphere and kept when they fall on land.
 * Run with `pnpm build:land`; the output is committed.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'

const STEP = 1.45
const MAX_LAT = 84

const require = createRequire(import.meta.url)
const world = JSON.parse(readFileSync(require.resolve('world-atlas/land-110m.json'), 'utf8')) as Topology
const land = feature(world, world.objects.land)

const round = (v: number) => Math.round(v * 10) / 10
const dots: number[] = []
for (let lat = -MAX_LAT; lat <= MAX_LAT; lat += STEP) {
  const count = Math.max(1, Math.round((360 / STEP) * Math.cos((lat * Math.PI) / 180)))
  for (let i = 0; i < count; i++) {
    const lon = -180 + (i * 360) / count
    if (geoContains(land, [lon, lat])) dots.push(round(lon), round(lat))
  }
}

writeFileSync('src/globe/land-dots.json', JSON.stringify(dots) + '\n')
console.log(`${dots.length / 2} land points written to src/globe/land-dots.json`)
