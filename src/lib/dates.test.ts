import { describe, expect, it } from 'vitest'
import { greetingFor, nextSevenDays } from './dates'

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

describe('this week (seven days from today)', () => {
  it('starts with today and labels each day with its real weekday', () => {
    const week = nextSevenDays(new Date(2026, 11, 8, 15, 0)) // Tuesday 8 Dec 2026, afternoon
    expect(week.map((d) => d.label)).toEqual(['TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN', 'MON'])
    expect(week.map((d) => d.date.getDate())).toEqual([8, 9, 10, 11, 12, 13, 14])
    expect(week.map((d) => d.isToday)).toEqual([true, false, false, false, false, false, false])
  })

  it('crosses month and year boundaries', () => {
    const week = nextSevenDays(new Date(2026, 11, 29)) // Tuesday 29 Dec 2026
    expect(week.map((d) => d.date.getDate())).toEqual([29, 30, 31, 1, 2, 3, 4])
    expect(week[3].date).toEqual(new Date(2027, 0, 1))
    expect(week[3].label).toBe('FRI')
  })

  it('works from a Sunday and a Saturday', () => {
    expect(nextSevenDays(new Date(2026, 11, 6))[0].label).toBe('SUN')
    expect(nextSevenDays(new Date(2026, 11, 12)).map((d) => d.label)).toEqual(['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'])
  })

  it('handles daylight-saving changes without skipping or repeating a day', () => {
    // Europe/US clocks change in late March / early November; dates must stay consecutive.
    const days = nextSevenDays(new Date(2027, 2, 26)).map((d) => d.date.getDate())
    expect(days).toEqual([26, 27, 28, 29, 30, 31, 1])
  })
})
