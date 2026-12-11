import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Show, Trick } from '../types'
import { picture } from './picture'
import type { Mood } from './sprites'

const SLEEP_AFTER_MS = 2 * 60 * 1000
const MENU_CLOSES_AFTER_MS = 10 * 1000

const COLUMNS = 18
const ROWS = 6
const MENU_COLUMNS = 14
const MASCOT_COLUMNS = 12 // room left for the app's own mascot at the corner

const TRICKS: { id: Trick; label: string; ms: number }[] = [
  { id: 'fly', label: 'Fly', ms: 4000 },
  { id: 'flip', label: 'Somersault', ms: 2400 },
  { id: 'dance', label: 'Dance', ms: 4800 },
  { id: 'love', label: 'Send love', ms: 3600 },
  { id: 'screech', label: 'Screech', ms: 2400 },
]

const isAsleep = atom({ plugin: 'pixel-bat', key: 'isAsleep' } as const, false)
const isMenuOpen = atom({ plugin: 'pixel-bat', key: 'isMenuOpen' } as const, false)
const show = atom({ plugin: 'pixel-bat', key: 'show' } as const, null)

let bedtime: Timer | undefined
let curtain: Timer | undefined
let menuTimeout: Timer | undefined
let runs = 0

// Awake now, asleep once nothing has happened for a while.
async function wake($: EngineInterface) {
  bedtime?.cancel()
  bedtime = $.clock.after(SLEEP_AFTER_MS, () => void update($, isAsleep, () => true))
  await update($, isAsleep, () => false)
}

async function sleep($: EngineInterface) {
  bedtime?.cancel()
  curtain?.cancel()
  await update($, show, () => null)
  await update($, isAsleep, () => true)
}

async function closeMenu($: EngineInterface) {
  menuTimeout?.cancel()
  await update($, isMenuOpen, () => false)
}

async function toggleMenu($: EngineInterface) {
  if (await read($, isMenuOpen)) return closeMenu($)
  menuTimeout?.cancel()
  menuTimeout = $.clock.after(MENU_CLOSES_AFTER_MS, () => void update($, isMenuOpen, () => false))
  await update($, isMenuOpen, () => true)
}

async function pick($: EngineInterface, id: unknown) {
  await closeMenu($)
  if (id === 'sleep') return sleep($)
  await wake($)

  const trick = TRICKS.find(each => each.id === id)
  if (trick === undefined) return
  curtain?.cancel()
  runs += 1
  const next: Show = { trick: trick.id, run: runs }
  await update($, show, () => next)
  curtain = $.clock.after(trick.ms, () => void update($, show, () => null))
}

async function look($: EngineInterface, isWorking: boolean) {
  const act = await read($, show)
  const isDozing = !isWorking && (await read($, isAsleep))
  const mood: Mood = act?.trick ?? (isWorking ? 'working' : isDozing ? 'asleep' : 'awake')
  const items = TRICKS.map(({ id, label }) => ({ id: id as string, label }))
  if (isDozing) items.push({ id: 'wake', label: 'Wake up' })
  else if (!isWorking) items.push({ id: 'sleep', label: 'Sleep' })

  return { mood, run: act?.run ?? 0, items }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // Timers do not outlive a reload, so nothing they would end may either.
    await update($, show, () => null)
    await update($, isMenuOpen, () => false)
    await wake($)
    return next(e)
  })
  on('prompt.submit', async ($, e, next) => {
    await closeMenu($)
    await wake($)
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    await wake($)
    return next(e)
  })

  on('ui.message', async ($, e, next) => {
    const data = e.data as { click?: string; pick?: string } | null
    if (data?.click === 'bat') await toggleMenu($)
    else if (data?.pick !== undefined) await pick($, data.pick)
    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    // Its pixels are parts of a cell, which a terminal cannot draw.
    if (e.surface !== 'desktop') return next(e)

    const { Box, Client } = $.ui.resolve(e)
    const { isWorking, maxColumns, floatRows, floatColumns } = e.props
    const { mood, run, items } = await look($, isWorking)
    const bat = (
      <Client
        key="bat"
        module="./bat.tsx"
        props={{ mood, run }}
        width={COLUMNS}
        height={ROWS}
      />
    )

    const isBeside = maxColumns >= COLUMNS
    if (!isBeside && (floatRows < ROWS || floatColumns < COLUMNS + MASCOT_COLUMNS)) return next(e)

    // Above the bat where that fits, else to the left of it.
    const isTall = floatRows >= ROWS + items.length
    const menuBottom = isBeside || !isTall ? 0 : ROWS
    const menuRight = (isBeside ? 0 : MASCOT_COLUMNS) + (isTall ? 0 : COLUMNS + 1)
    const menu = (await read($, isMenuOpen)) && (
      <Box
        position="absolute"
        anchor="above"
        bottom={menuBottom}
        right={menuRight}
        width={MENU_COLUMNS}
        height={items.length}
      >
        <Client
          key="menu"
          module="./menu.tsx"
          props={{ items }}
          width={MENU_COLUMNS}
          height={items.length}
        />
      </Box>
    )

    if (isBeside) {
      return (
        <Box width={COLUMNS} height={ROWS}>
          {bat}
          {menu}
        </Box>
      )
    }

    // No room beside the message box: hover above it instead.
    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" right={MASCOT_COLUMNS} width={COLUMNS} height={ROWS}>
          {bat}
        </Box>
        {menu}
      </Box>
    )
  })

  // The mobile app has no room beside its message box, so there the bat sits
  // above it: one animated picture, with a button that opens its tricks.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'mobile' || e.props.hasSurvey) return next(e)

    const { Box, Button, Svg } = $.ui.resolve(e)
    const { mood, items } = await look($, e.props.isWorking)
    const isOpen = await read($, isMenuOpen)

    return (
      <Box flexDirection="column">
        <Box alignItems="center" gap={1}>
          <Svg source={picture(mood)} alt={`Pixel bat: ${mood}`} width={119} height={84} isInteractive />
          <Button key="tricks" label={isOpen ? 'Close' : 'Tricks'} onPress={() => toggleMenu($)} />
        </Box>
        {isOpen && (
          <Box flexWrap="wrap" gap={1}>
            {items.map(item => (
              <Button key={item.id} label={item.label} onPress={() => pick($, item.id)} />
            ))}
          </Box>
        )}
      </Box>
    )
  })
}
