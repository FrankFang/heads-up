import { expect, mock, test } from 'claude-code/testing'
import type { On, RenderNode } from 'claude-code'

const BAND = {
  plugin: 'heads-up',
  component: 'AbovePrompt',
  requestId: 'heads-up',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 12 },
    view: {},
  },
} as const

const USAGE = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
}

const NOTE = {
  show: true,
  tag: 'Heads up',
  topic: 'sessions table retention',
  learn: 'The cleanup job deletes sessions older than 30 days.',
  title: 'Sessions drop after 30 days',
  body: 'The cleanup job deletes anything older than 30 days from the sessions table.',
  detail:
    'pruneSessions() in jobs/nightly.ts deletes rows older than 30 days. The weekly report reads 90 days back, so it will silently shrink.',
}

const engine = (on: On, reply: string | ((prompt: string) => string)) => {
  const forks: string[] = []
  mock.clock(on)
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'heads-up' } }))
  on('tool.call', () => ({ result: {} }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('ui.toast', () => ({ value: undefined }))
  on('model.fork', (_, e) => {
    forks.push(e.prompt)
    const value = {
      isAnswered: true,
      text: typeof reply === 'string' ? reply : reply(e.prompt),
      usage: USAGE,
    } as const
    return { value }
  })
  return forks
}

const turn = (id: string) =>
  ({
    answer: 'done',
    durationMs: 1,
    isAborted: false,
    turnId: id,
    reason: 'answer',
  }) as const

const settle = async () => {
  for (let i = 0; i < 200; i++) await Promise.resolve()
}

/**
 * The `flexDirection` of the first Box holding a Button directly — the card's
 * row of controls. Read structurally: the drawn tree also carries engine nodes
 * with no props or children.
 */
const buttonRowDirection = (node: RenderNode): unknown => {
  if (typeof node === 'string') return undefined
  const n = node as { type?: unknown; props?: Record<string, unknown>; children?: RenderNode[] }
  const kids = n.children ?? []
  if (n.type === 'Box' && kids.some((k) => typeof k !== 'string' && k.type === 'Button')) {
    return n.props?.flexDirection
  }
  for (const k of kids) {
    const hit = buttonRowDirection(k)
    if (hit !== undefined) return hit
  }
  return undefined
}

test('reviews once per 5 turns and shows the note', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })

  for (let i = 1; i <= 4; i++) await $.turn.complete(turn(`t${i}`))
  expect(forks.length).toBe(0)

  await $.turn.complete(turn('t5'))
  await settle()

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(forks.length).toBe(1)
    expect(forks[0]).toContain('last 5 user turns')
    expect(await ui.find({ text: /Sessions drop after 30 days/ })).toBeDefined()
    await ui.unmount()
  }
})

test('a window with no tool call costs no model call', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  expect(forks.length).toBe(0)
})

test('more expands the note without a model call', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ text: /anything older than 30 days from the sessions table/ })).toBeDefined()
  await ui.press({ key: 'more' })
  expect(await ui.find({ text: /pruneSessions/ })).toBeDefined()
  expect(forks.length).toBe(1)
  await ui.unmount()
})

test('the buttons sit in one horizontal row', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(buttonRowDirection(await ui.drawn())).toBe('row')
  await ui.unmount()
})

test('dismiss closes the card and records the rating', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'dismiss' })
  expect(await ui.find({ text: /Sessions drop after 30 days/ })).toBeUndefined()
  expect(forks.length).toBe(1)
  await ui.unmount()
})

test('known blocks the topic for good', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'known' })
  expect(await ui.find({ text: /Sessions drop after 30 days/ })).toBeUndefined()

  // The same note comes back in the next window; it must be dropped now.
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`u${i}`))
  await settle()
  expect(forks.length).toBe(2)
  expect(await ui.find({ text: /Sessions drop after 30 days/ })).toBeUndefined()
  await ui.unmount()
})

test('a silent review leaves the band to others', async ($, on) => {
  const forks = engine(on, '{"show": false}')
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(forks.length).toBe(1)
  expect(await ui.find({ text: /heads-up: reviewing/ })).toBeUndefined()
  await ui.unmount()
})

test('chat quotes the note into the prompt behind a guard header', async ($, on) => {
  const forks = engine(on, JSON.stringify(NOTE))
  const fills: string[] = []
  on('prompt.fill', (_, e) => {
    fills.push(e.text)
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  for (let i = 1; i <= 5; i++) await $.turn.complete(turn(`t${i}`))
  await settle()

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'chat' })

  expect(forks.length).toBe(1)
  expect(fills.length).toBe(1)
  expect(fills[0]).toContain('the person did not write this')
  expect(fills[0]).toContain('> Sessions drop after 30 days')
  expect(await ui.find({ text: /Sessions drop after 30 days/ })).toBeUndefined()
  await ui.unmount()
})





