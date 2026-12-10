import { describe, expect, it } from 'vitest'
import { formatClock, formatDuration, parseClock, positionBetween, scheduleDay, type Stop } from './stops'

function stop(destination: string, travel: number | null, stayMin: number | null, override: string | null = null): Stop {
  return {
    id: destination,
    trip_id: 't',
    day_number: 1,
    position: 1,
    destination,
    travel_mode: 'car',
    travel_minutes: travel,
    stay_minutes: stayMin,
    start_time_override: override,
    note: '',
    dest_lat: null,
    dest_lon: null,
  }
}

describe('times', () => {
  it('parses and formats clock times', () => {
    expect(parseClock('08:30:00')).toBe(510)
    expect(parseClock('8.30')).toBe(510)
    expect(parseClock('24:00')).toBeNull()
    expect(parseClock('')).toBeNull()
    expect(formatClock(510)).toBe('08:30')
    expect(formatClock(1440 + 15)).toBe('00:15')
    expect(formatDuration(365)).toBe('6h 05m')
    expect(formatDuration(45)).toBe('45m')
  })

  it('works out the sheet like the Bang Kachao example', () => {
    const s = scheduleDay({ start_time: '08:30:00', start_place: 'home' }, [
      stop('mrt ladprao', 55, 15),
      stop('mrt QSNCC', 35, 5),
      stop('home', 40, null),
    ])
    expect(s.rows.map((r) => [r.startAt, formatClock(r.leave), formatClock(r.arrive)])).toEqual([
      ['home', '08:30', '09:25'],
      ['mrt ladprao', '09:40', '10:15'],
      ['mrt QSNCC', '10:20', '11:00'],
    ])
    expect(s.rows[0].ownStart).toBe(true)
    expect(formatClock(s.end)).toBe('11:00')
    expect(s.travel).toBe(130)
    expect(s.stay).toBe(20)
  })

  it('lets a row start later than the one above finishes', () => {
    const s = scheduleDay({ start_time: '09:00:00', start_place: null }, [stop('pier', 10, 5), stop('island', 15, 30, '10:00:00'), stop('cafe', 5, 0)])
    expect(s.rows.map((r) => formatClock(r.leave))).toEqual(['09:00', '10:00', '10:45'])
    expect(s.rows[0].startAt).toBe('')
  })

  it('places stops between neighbours', () => {
    expect(positionBetween(null, null)).toBe(1)
    expect(positionBetween(3, null)).toBe(4)
    expect(positionBetween(null, 1)).toBe(0)
    expect(positionBetween(1, 2)).toBe(1.5)
  })
})

describe('typeClock', () => {
  it('shapes typed times', async () => {
    const { typeClock } = await import('./stops')
    expect(typeClock('0830')).toBe('08:30')
    expect(typeClock('8.30')).toBe('8:30')
    expect(typeClock('08')).toBe('08')
    expect(typeClock('12:3a')).toBe('12:3')
  })
})
