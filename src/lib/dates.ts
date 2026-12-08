/** "Morning" 05:00–11:59, "Afternoon" 12:00–17:59, "Evening" otherwise (user's local time). */
export function greetingFor(date: Date): 'Morning' | 'Afternoon' | 'Evening' {
  const h = date.getHours()
  if (h >= 5 && h < 12) return 'Morning'
  if (h >= 12 && h < 18) return 'Afternoon'
  return 'Evening'
}

export type WeekDay = { date: Date; label: string; isToday: boolean }

const LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const

/**
 * "This week": seven days starting today, so today is always first (left).
 * Labels follow the real weekday of each date.
 */
export function nextSevenDays(today: Date): WeekDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    return { date, label: LABELS[date.getDay()], isToday: i === 0 }
  })
}
