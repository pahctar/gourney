import { describe, expect, it } from 'vitest'
import {
  addDaysIso,
  checkTripRange,
  dayLabel,
  formatTripDates,
  isoToTripText,
  maskTripDate,
  monthWeeks,
  parseTripDate,
  todayIso,
  tripLength,
} from './tripDates'

describe('maskTripDate', () => {
  it('adds slashes while typing digits', () => {
    expect(maskTripDate('2')).toBe('2')
    expect(maskTripDate('231')).toBe('23/1')
    expect(maskTripDate('231226')).toBe('23/12/26')
    expect(maskTripDate('23122026')).toBe('23/12/2026')
    expect(maskTripDate('23/12/26')).toBe('23/12/26')
    expect(maskTripDate('ab23-12')).toBe('23/12')
  })
})

describe('parseTripDate', () => {
  it('reads DD/MM/YY as 20YY and DD/MM/YYYY', () => {
    expect(parseTripDate('23/12/26')).toEqual({ ok: true, value: '2026-12-23' })
    expect(parseTripDate('1/2/2027')).toEqual({ ok: true, value: '2027-02-01' })
  })
  it('asks for a full date when empty or partial', () => {
    expect(parseTripDate('')).toEqual({ ok: false, error: 'Enter a full date.' })
    expect(parseTripDate('23/12')).toEqual({ ok: false, error: 'Enter a full date.' })
    expect(parseTripDate('23/12/202')).toEqual({ ok: false, error: 'Enter a full date.' })
  })
  it('rejects impossible dates', () => {
    expect(parseTripDate('31/02/26')).toEqual({ ok: false, error: 'Enter a real date.' })
    expect(parseTripDate('12/13/26')).toEqual({ ok: false, error: 'Enter a real date.' })
    expect(parseTripDate('29/02/28')).toEqual({ ok: true, value: '2028-02-29' })
  })
})

describe('trip range', () => {
  it('counts both ends', () => {
    expect(tripLength('2025-12-23', '2025-12-24')).toBe(2)
    expect(tripLength('2025-12-23', '2025-12-23')).toBe(1)
  })
  it('rejects a last day before the first, and trips over 30 days', () => {
    expect(checkTripRange('2025-12-24', '2025-12-23')).toBe("The last day can't be before the first day.")
    expect(checkTripRange('2026-01-01', '2026-01-30')).toBeNull()
    expect(checkTripRange('2026-01-01', '2026-01-31')).toBe('Trips can be up to 30 days.')
  })
})

describe('formatTripDates', () => {
  it('uses the Figma style', () => {
    expect(formatTripDates('2025-12-23', '2025-12-24')).toBe('December 23-24, 2025')
    expect(formatTripDates('2025-12-23', '2025-12-23')).toBe('December 23, 2025')
    expect(formatTripDates('2026-01-30', '2026-02-02')).toBe('January 30 – February 2, 2026')
    expect(formatTripDates('2025-12-30', '2026-01-02')).toBe('December 30, 2025 – January 2, 2026')
  })
})

describe('dayLabel', () => {
  it('reads "Day N - date weekday"', () => {
    expect(dayLabel('2026-12-23', 1)).toBe('Day 1 - 23 Wed')
    expect(dayLabel('2025-12-23', 1)).toBe('Day 1 - 23 Tue')
    expect(dayLabel('2025-12-23', 2)).toBe('Day 2 - 24 Wed')
    expect(dayLabel('2025-12-31', 2)).toBe('Day 2 - 1 Thu')
  })
})

describe('calendar helpers', () => {
  it('lays out December 2025 starting on Monday the 1st', () => {
    const weeks = monthWeeks(2025, 11)
    expect(weeks[0]).toEqual([null, '2025-12-01', '2025-12-02', '2025-12-03', '2025-12-04', '2025-12-05', '2025-12-06'])
    expect(weeks[weeks.length - 1]).toEqual(['2025-12-28', '2025-12-29', '2025-12-30', '2025-12-31', null, null, null])
  })

  it('converts and adds days', () => {
    expect(isoToTripText('2026-01-05')).toBe('05/01/26')
    expect(addDaysIso('2025-12-23', 29)).toBe('2026-01-21')
    expect(addDaysIso('2028-02-28', 1)).toBe('2028-02-29')
    expect(todayIso(new Date(2026, 11, 10, 23, 30))).toBe('2026-12-10')
  })
})
