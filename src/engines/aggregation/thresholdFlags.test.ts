import { describe, expect, it } from 'vitest'
import { mib } from '@/engines/units'
import type { DatastoreAggregate } from '@/types/estate'
import { computeThresholdFlags } from './thresholdFlags'

const dsAgg = (usedRatio: number, key = 'ds'): DatastoreAggregate => ({
  key,
  name: key,
  type: 'VMFS',
  capacityMib: mib(1000),
  freeMib: mib(1000 * (1 - usedRatio)),
  usedMib: mib(1000 * usedRatio),
  usedRatio,
  provisionedMib: mib(800),
  overProvisionRatio: 0.8,
  sharedDuplicateCount: 1,
})

const DEFAULTS = { dsUsedPct: 85, luUsedPct: 85 }

describe('computeThresholdFlags — factual flags (D-04)', () => {
  it('flags a datastore strictly OVER the line (> boundary), LU on its own line', () => {
    const out = computeThresholdFlags([dsAgg(0.85, 'exact'), dsAgg(0.86, 'over')], DEFAULTS)
    // 85% is NOT > 85 → not flagged; 86% is
    expect(out.dsFlagged).toEqual([false, true])
    expect(out.luFlagged).toEqual([false, true])
    expect(out.counts.ds).toBe(1)
    expect(out.counts.lu).toBe(1)
  })

  it('honours edited thresholds (LU line independent of datastore line)', () => {
    const out = computeThresholdFlags([dsAgg(0.7)], {
      dsUsedPct: 85,
      luUsedPct: 60,
    })
    expect(out.dsFlagged).toEqual([false]) // 70% not > 85
    expect(out.luFlagged).toEqual([true]) // 70% > 60
  })
})
