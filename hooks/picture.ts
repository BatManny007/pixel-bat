import { ACTS, COLORS, TICK_MS } from './sprites'
import type { Mood } from './sprites'

const ROW_CELLS = 0.32 // a sprite's drops are in cells; this many to a pixel row

// A mood as one looping SVG: every frame is drawn, and shown on its ticks.
// Where animation does not run, the still frame is what shows.
export const picture = (mood: Mood): string => {
  const { frames, drop, frameAt, cycle, still } = ACTS[mood]
  const ticks = Array.from({ length: cycle }, (_, tick) => frameAt(tick))

  const groups = frames.map((rows, index) => {
    const paths = new Map<string, string>()
    rows.forEach((row, y) => {
      for (const strip of row.matchAll(/([a-zA-Z])\1*/g)) {
        const color = COLORS[strip[1]!]!
        const bar = `M${strip.index} ${y}h${strip[0].length}v1h-${strip[0].length}z`
        paths.set(color, (paths.get(color) ?? '') + bar)
      }
    })
    const art = [...paths].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('')
    const values = ticks.map(frame => (frame === index ? 1 : 0)).join(';')
    const y = ((drop?.[index] ?? 0) / ROW_CELLS).toFixed(2)

    return (
      `<g transform="translate(0 ${y})" opacity="${index === still ? 1 : 0}">` +
      `<animate attributeName="opacity" calcMode="discrete" repeatCount="indefinite" ` +
      `dur="${(cycle * TICK_MS) / 1000}s" values="${values}"/>${art}</g>`
    )
  })

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 17 12" width="119" height="84" ` +
    `shape-rendering="crispEdges">${groups.join('')}</svg>`
  )
}
