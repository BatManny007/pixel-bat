import { expect, mock, test } from 'claude-code/testing'

const site = (props: object) => ({
  plugin: 'pixel-bat', component: 'BesidePrompt' as const, requestId: 'beside', surface: 'desktop' as const,
  props: { maxColumns: 20, floatRows: 10, floatColumns: 90, isWorking: false, view: {}, ...props },
})
const EYE = '#ffe27a'
const PERCH = '#8a6a4f'
const SNORE = '#a9a3c4'
const MINUTE = 60_000

for (const [name, room] of [['gutter', {}], ['floating', { maxColumns: 0 }]] as const) {
  test(`${name}: awake when idle, blinks, hides over text`, async $ => {
    const ui = await $.ui.mount(site(room))
    const draw = async () => JSON.stringify(await ui.drawn({ in: 'bat' }))
    expect(await draw()).toContain(PERCH)
    expect(await draw()).toContain(EYE)
    await ui.advance(100 * 43)
    expect((await draw()).includes(EYE)).toBe(false)
    await ui.resize({ columns: 18, rows: 6 })
    await ui.setBeneath([{ x: 0, y: 0, columns: 3, rows: 1, kind: 'conversation' }])
    expect((await draw()).includes(PERCH)).toBe(false)
    await ui.unmount()
  })
  test(`${name}: flaps while working`, async $ => {
    const ui = await $.ui.mount(site({ ...room, isWorking: true }))
    const draw = async () => JSON.stringify(await ui.drawn({ in: 'bat' }))
    const first = await draw()
    expect(first.includes(PERCH)).toBe(false)
    await ui.advance(200)
    expect((await draw()) === first).toBe(false)
    await ui.unmount()
  })
}

test('falls asleep after two quiet minutes; a prompt wakes it and restarts the wait', async ($, on) => {
  const clock = mock.clock(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }) as never)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(site({}))
  const draw = async () => JSON.stringify(await ui.drawn({ in: 'bat' }))

  await clock.advance(1.9 * MINUTE)
  expect(await draw()).toContain(EYE)
  await clock.advance(0.2 * MINUTE)
  expect((await draw()).includes(EYE)).toBe(false)
  await ui.advance(2400)
  expect(await draw()).toContain(SNORE)

  await $.prompt.submit({ text: 'hi' } as never)
  await ui.advance(300)
  expect(await draw()).toContain(EYE)
  await clock.advance(1.9 * MINUTE)
  expect((await draw()).includes(SNORE)).toBe(false)
  await clock.advance(0.2 * MINUTE)
  expect((await draw()).includes(EYE)).toBe(false)
  await ui.unmount()
})

for (const [name, room] of [['gutter', {}], ['floating', { maxColumns: 0 }]] as const) {
  test(`${name}: a click opens the menu, every pick plays, and a click closes it`, async ($, on) => {
    const clock = mock.clock(on)
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('ui.message', () => ({}))
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount(site(room))
    const bat = async () => JSON.stringify(await ui.drawn({ in: 'bat' }))
    const menu = () => ui.find({ key: 'menu' })
    const clickBat = () => ui.pointer({ type: 'down', x: 5, y: 2, button: 'left', in: 'bat' })
    const choose = async (y: number) => {
      await clickBat()
      await ui.pointer({ type: 'down', x: 3, y, button: 'left', in: 'menu' })
    }

    expect(await menu()).toBe(undefined)
    await clickBat()
    expect(JSON.stringify(await ui.drawn({ in: 'menu' }))).toContain('Somersault')
    await clickBat()
    expect(await menu()).toBe(undefined)

    // Left alone, the menu closes by itself.
    await clickBat()
    await clock.advance(10_000)
    expect(await menu()).toBe(undefined)

    const seen = new Set<string>()
    for (let row = 0; row < 5; row++) {
      await choose(row)
      expect(await menu()).toBe(undefined)
      await ui.advance(400)
      seen.add(await bat())
      await clock.advance(5000)
      await ui.advance(200)
      expect(await bat()).toContain(PERCH)
    }
    expect(seen.size).toBe(5)

    await choose(5) // Sleep
    await ui.advance(1200)
    expect(await bat()).toContain(SNORE)
    await clickBat()
    expect(JSON.stringify(await ui.drawn({ in: 'menu' }))).toContain('Wake up')
    await ui.pointer({ type: 'down', x: 3, y: 5, button: 'left', in: 'menu' })
    await ui.advance(200)
    expect(await bat()).toContain(EYE)
    await ui.unmount()
  })
}

test('mobile: an animated bat above the prompt, its tricks on buttons', async ($, on) => {
  const clock = mock.clock(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'mobile', isInteractive: true } as never)
  const above = (surface: 'mobile' | 'desktop') => ({
    plugin: 'pixel-bat', component: 'AbovePrompt' as const, requestId: 'above', surface,
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 20, bodyColumns: 40, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  })
  const ui = await $.ui.mount(above('mobile') as never) as any
  const alt = async () => JSON.stringify(await ui.drawn())

  expect(await alt()).toContain('Pixel bat: awake')
  expect(await alt()).toContain('<animate')
  expect(await ui.find({ key: 'dance' })).toBe(undefined)
  for (const trick of ['fly', 'flip', 'dance', 'love', 'screech']) {
    await ui.press({ key: 'tricks' })
    await ui.press({ key: trick })
    expect(await alt()).toContain(`Pixel bat: ${trick}`)
    expect(await ui.find({ key: 'dance' })).toBe(undefined)
    await clock.advance(5000)
    expect(await alt()).toContain('Pixel bat: awake')
  }
  await ui.press({ key: 'tricks' })
  await ui.press({ key: 'sleep' })
  expect(await alt()).toContain('Pixel bat: asleep')
  await ui.unmount()

  const desk = await $.ui.mount(above('desktop') as never) as any
  expect(JSON.stringify(await desk.drawn()).includes('Pixel bat')).toBe(false)
  await desk.unmount()
})
