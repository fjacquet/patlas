import type { ParseError, Snapshot } from '@/types'

/**
 * Main-thread surface for the parser. This module MUST NOT import `xlsx` —
 * SheetJS lives only in the worker chunk (Pitfall 9 / STRIDE T-04-08). Vite
 * code-splits `parser.worker.ts` into its own bundle via the `new URL(...,
 * import.meta.url)` pattern.
 */

type ParseRequest = { kind: 'parse'; buf: ArrayBuffer; filename: string; mtime: number }
type ParseResponse =
  | { kind: 'ok'; snapshot: Omit<Snapshot, 'id' | 'parsedAt'>; warnings: ParseError[] }
  | {
      kind: 'err'
      error: { name: string; message: string; sheet?: string; column?: string; kind?: string }
    }

// Module-scope singleton so multiple file drops reuse one worker
// (RESEARCH.md L432-438).
let worker: Worker | null = null

const getWorker = (): Worker => {
  if (!worker) {
    worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
  }
  return worker
}

type ParseResult = { snapshot: Omit<Snapshot, 'id' | 'parsedAt'>; warnings: ParseError[] }

const parseOne = async (file: File): Promise<ParseResult> => {
  const w = getWorker()
  const buf = await file.arrayBuffer()
  return new Promise((resolve, reject) => {
    const done = () => {
      w.removeEventListener('message', onMessage)
      w.removeEventListener('error', onError)
    }
    const onMessage = (e: MessageEvent<ParseResponse>) => {
      done()
      if (e.data.kind === 'ok') {
        resolve({ snapshot: e.data.snapshot, warnings: e.data.warnings })
      } else {
        reject(Object.assign(new Error(e.data.error.message), e.data.error))
      }
    }
    // A crashed or unloadable worker never replies: reject and drop it so the
    // next parse starts a fresh one instead of hanging.
    const onError = (e: ErrorEvent) => {
      done()
      worker = null
      reject(new Error(e.message || 'Parser worker failed'))
    }
    w.addEventListener('message', onMessage)
    w.addEventListener('error', onError)
    const msg: ParseRequest = {
      kind: 'parse',
      buf,
      filename: file.name,
      mtime: file.lastModified,
    }
    // Transferable: `buf` is neutered on the main thread after this (zero-copy).
    w.postMessage(msg, [buf])
  })
}

// One parse in flight at a time across ALL callers: replies carry no request
// id, so overlapping calls would resolve each other's listeners.
let queue: Promise<unknown> = Promise.resolve()

export const parseInWorker = (file: File): Promise<ParseResult> => {
  const run = () => parseOne(file)
  const result = queue.then(run, run)
  queue = result.catch(() => undefined)
  return result
}
