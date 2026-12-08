import { describe, expect, it } from 'vitest'
import { currentWeek, greetingFor } from './dates'

const at = (h: number, m = 0) => new Date(2026, 11, 8, h, m)

describe('greeting', () => {
  it.each([
    [5, 0, 'Morning'],
    [11, 59, 'Morning'],
    [12, 0, 'Afternoon'],
    [17, 59, 'Afternoon'],
    [18, 0, 'Evening'],
    [23, 30, 'Evening'],
    [0, 0, 'Evening'],
    [4, 59, 'Evening'],
  ])('%i:%i → %s', (h, m, expected) => {
    expect(greetingFor(at(h, m))).toBe(expected)
  })
})

describe('this week', () => {
  it('runs Sunday to Saturday and marks today', () => {
    const week = currentWeek(new Date(2026, 11, 8)) // Tuesday 8 Dec 2026
    expect(week.map((d) => d.label)).toEqual(['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'])
    expect(week.map((d) => d.date.getDate())).toEqual([6, 7, 8, 9, 10, 11, 12])
    expect(week.filter((d) => d.isToday).map((d) => d.label)).toEqual(['TUE'])
  })

  it('crosses month and year boundaries', () => {
    const week = currentWeek(new Date(2027, 0, 1)) // Friday 1 Jan 2027
    expect(week[0].date).toEqual(new Date(2026, 11, 27))
    expect(week[6].date).toEqual(new Date(2027, 0, 2))
    expect(week[5].isToday).toBe(true)
  })

  it('works when today is Sunday or Saturday', () => {
    expect(currentWeek(new Date(2026, 11, 6))[0].isToday).toBe(true)
    expect(currentWeek(new Date(2026, 11, 12))[6].isToday).toBe(true)
  })
})
