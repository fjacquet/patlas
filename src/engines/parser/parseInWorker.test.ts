import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * jsdom can't drive a real module Worker, so we stub the global `Worker`
 * constructor. This exercises `parseInWorker`'s main-thread half: the
 * singleton, the transferable post, and the ok/err response branches.
 */

type Listener = (e: MessageEvent) => void
type ErrListener = (e: ErrorEvent) => void

class FakeWorker {
  static instances = 0
  static lastResponse: unknown = { kind: 'ok', snapshot: { guests: [] }, warnings: [] }
  listeners = new Set<Listener>()
  errListeners = new Set<ErrListener>()
  posted: unknown[] = []
  constructor(_url: URL, _opts: unknown) {
    FakeWorker.instances += 1
  }
  addEventListener(type: 'message' | 'error', cb: Listener | ErrListener) {
    if (type === 'error') this.errListeners.add(cb as ErrListener)
    else this.listeners.add(cb as Listener)
  }
  removeEventListener(type: 'message' | 'error', cb: Listener | ErrListener) {
    if (type === 'error') this.errListeners.delete(cb as ErrListener)
    else this.listeners.delete(cb as Listener)
  }
  static failNext = false
  postMessage(msg: unknown, _transfer?: unknown[]) {
    this.posted.push(msg)
    if (FakeWorker.failNext) {
      FakeWorker.failNext = false
      queueMicrotask(() => {
        for (const cb of [...this.errListeners]) cb({ message: 'boom' } as ErrorEvent)
      })
      return
    }
    queueMicrotask(() => {
      for (const cb of [...this.listeners]) {
        cb({ data: FakeWorker.lastResponse } as MessageEvent)
      }
    })
  }
}

vi.stubGlobal('Worker', FakeWorker as unknown as typeof Worker)

const file = (name = 'x.xlsx') =>
  ({
    name,
    lastModified: 123,
    arrayBuffer: async () => new ArrayBuffer(8),
  }) as unknown as File

afterEach(() => {
  vi.resetModules()
  FakeWorker.instances = 0
})

describe('parseInWorker', () => {
  it('resolves with snapshot + warnings on a kind:ok response', async () => {
    FakeWorker.lastResponse = {
      kind: 'ok',
      snapshot: { guests: [{ vmName: 'a' }] },
      warnings: [{ sheet: 'vDatastore', kind: 'missing-sheet', message: 'm' }],
    }
    const { parseInWorker } = await import('./parseInWorker')
    const out = await parseInWorker(file())
    expect(out.snapshot).toMatchObject({ guests: [{ vmName: 'a' }] })
    expect(out.warnings).toHaveLength(1)
  })

  it('reuses one worker across multiple parses (singleton)', async () => {
    FakeWorker.lastResponse = { kind: 'ok', snapshot: {}, warnings: [] }
    const { parseInWorker } = await import('./parseInWorker')
    await parseInWorker(file('a.xlsx'))
    await parseInWorker(file('b.xlsx'))
    expect(FakeWorker.instances).toBe(1)
  })

  it('rejects with a named Error carrying sheet/kind on a kind:err response', async () => {
    FakeWorker.lastResponse = {
      kind: 'err',
      error: {
        name: 'ParseError',
        message: 'missing sheet: vInfo (workbook contained: vHost)',
        sheet: 'vInfo',
        kind: 'missing-sheet',
      },
    }
    const { parseInWorker } = await import('./parseInWorker')
    await expect(parseInWorker(file())).rejects.toMatchObject({
      name: 'ParseError',
      message: /missing sheet: vInfo/,
      sheet: 'vInfo',
      kind: 'missing-sheet',
    })
  })

  it('rejects instead of hanging when the worker errors, then recovers', async () => {
    FakeWorker.lastResponse = { kind: 'ok', snapshot: {}, warnings: [] }
    const { parseInWorker } = await import('./parseInWorker')
    FakeWorker.failNext = true
    await expect(parseInWorker(file('a.xlsx'))).rejects.toThrow('boom')
    await expect(parseInWorker(file('b.xlsx'))).resolves.toBeDefined()
    expect(FakeWorker.instances).toBe(2)
  })

  it('serialises overlapping calls so each gets its own reply', async () => {
    const { parseInWorker } = await import('./parseInWorker')
    const order: string[] = []
    FakeWorker.lastResponse = { kind: 'ok', snapshot: { id: 'one' }, warnings: [] }
    const p1 = parseInWorker(file('a.xlsx')).then((r) =>
      order.push(`a:${(r.snapshot as { id?: string }).id}`),
    )
    const p2 = parseInWorker(file('b.xlsx')).then(() => order.push('b'))
    await Promise.all([p1, p2])
    expect(order).toEqual(['a:one', 'b'])
  })
})
