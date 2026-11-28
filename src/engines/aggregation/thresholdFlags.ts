import type { DatastoreAggregate } from '@/types/estate'

/**
 * P9 D-04 — purely factual threshold projection.
 *
 * Emits a per-row boolean (is the row at/over the user's configured used-%
 * line) plus a count per category. It states a measured fact only: it does
 * NOT rank, score, colour, label, or pass judgement on any row. The line
 * values come from the in-memory thresholds slice (D-02), user-editable.
 *
 *  - datastore: a deduped `DatastoreAggregate` whose `usedRatio * 100`
 *    is above `dsUsedPct` (the `>` boundary).
 *  - logical unit: the same NAA-keyed `DatastoreAggregate` set measured
 *    against `luUsedPct` — a second, independently-configurable line
 *    (D-03 A3 semantic), NOT a different data source.
 *
 * Pure: no React/Zustand/Zod/DOM; inputs never mutated.
 */

/** The two user-editable used-% lines (structurally the store's
 *  ThresholdConfig — kept local so the engine never imports the store). */
export interface ThresholdInput {
  dsUsedPct: number
  luUsedPct: number
}

/** RVTools-Analyser-class defaults (D-03): filesystem ≥90% used, datastore
 *  >85% used, LU >85% used. The single source of truth — the store
 *  re-exports this; `buildEstateView` uses it as the `opts.thresholds`
 *  fallback. Pure-engine home so neither the store nor the engine owns a
 *  duplicate literal. */
export const DEFAULT_THRESHOLDS: ThresholdInput = {
  dsUsedPct: 85,
  luUsedPct: 85,
}

export interface ThresholdFlags {
  /** Per `datastores[i]` — over the datastore line. */
  dsFlagged: boolean[]
  /** Per `datastores[i]` — over the logical-unit line. */
  luFlagged: boolean[]
  counts: { ds: number; lu: number }
}

export const computeThresholdFlags = (
  datastores: DatastoreAggregate[],
  thresholds: ThresholdInput,
): ThresholdFlags => {
  const dsFlagged = datastores.map((d) => d.usedRatio * 100 > thresholds.dsUsedPct)
  const luFlagged = datastores.map((d) => d.usedRatio * 100 > thresholds.luUsedPct)

  const count = (xs: boolean[]): number => xs.reduce((a, x) => a + (x ? 1 : 0), 0)

  return {
    dsFlagged,
    luFlagged,
    counts: { ds: count(dsFlagged), lu: count(luFlagged) },
  }
}
