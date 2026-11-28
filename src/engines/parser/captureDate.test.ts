import { describe, expect, it } from 'vitest'
import { filenameIsoDate } from './captureDate'

describe('filenameIsoDate', () => {
  it('extracts the ISO date+time from the filename', () => {
    expect(filenameIsoDate('report_2026-01-07_10.23.35.zip')?.toISOString()).toBe(
      '2026-01-07T10:23:35.000Z',
    )
  })

  it('extracts a date-only stamp as midnight UTC', () => {
    expect(filenameIsoDate('report-2026-01-07.xlsx')?.toISOString()).toBe(
      '2026-01-07T00:00:00.000Z',
    )
  })

  it('returns null when there is no stamp or it is an overflow date', () => {
    expect(filenameIsoDate('report.xlsx')).toBeNull()
    expect(filenameIsoDate('report-2026-13-45.xlsx')).toBeNull()
  })
})
