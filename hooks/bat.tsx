import type { ClientSurface } from 'claude-code'

import { ACTS, COLORS, TICK_MS } from './sprites'
import type { Mood } from './sprites'

export type BatProps = { mood: Mood; run: number }

// `live` is one object per instance: the timer and the pointer read what the
// last render saw.
type Live = { count: number; mood: Mood; run: number; isHidden: boolean }
type State = { live: Live; frame: number }

// 17 by 12 of these fill the region register.tsx gives the bat.
const PIXEL_W = 1.05
const PIXEL_H = 0.48
const DROP_SCALE = 1.5 // the sprites' drops were drawn for pixels this much smaller
const OVERLAP = 0.03 // hides hairline seams between pixel rows

export default function Bat({ mood, run }: BatProps, surface: ClientSurface<State>) {
  const { Box } = surface.elements
  let state = surface.state

  if (state === undefined) {
    const live: Live = { count: 0, mood, run, isHidden: false }
    state = { live, frame: 0 }
    surface.setState(state)
    surface.every(TICK_MS, () => {
      if (!surface.isWindowFocused || surface.isMotionReduced) return
      live.count += 1
      const frame = ACTS[live.mood].frameAt(live.count)
      if (surface.state?.frame !== frame) surface.setState({ live, frame })
    })
    surface.onPointer(event => {
      if (event.type === 'down' && !live.isHidden) surface.post({ click: 'bat' })
    })
  }

  const { live } = state
  const isNewAct = live.mood !== mood || live.run !== run
  if (isNewAct) Object.assign(live, { mood, run, count: 0 })

  // Never sits on top of the conversation's text.
  live.isHidden = surface.beneath.some(shape => shape.kind === 'conversation')
  if (live.isHidden) return <Box />

  const act = ACTS[mood]
  const frame = surface.isMotionReduced ? act.still : isNewAct ? 0 : state.frame
  const rows = act.frames[frame] ?? act.frames[0]!
  const drop = act.drop?.[frame] ?? 0

  return (
    <Box width="100%" height="100%">
      {rows.flatMap((row, y) =>
        [...row.matchAll(/([a-zA-Z])\1*/g)].map(strip => (
          <Box
            position="absolute"
            left={strip.index * PIXEL_W}
            top={drop * DROP_SCALE + y * PIXEL_H}
            width={strip[0].length * PIXEL_W}
            height={PIXEL_H + OVERLAP}
            backgroundColor={COLORS[strip[1]!]}
          />
        )),
      )}
    </Box>
  )
}
