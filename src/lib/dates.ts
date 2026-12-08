/** "Morning" 05:00–11:59, "Afternoon" 12:00–17:59, "Evening" otherwise (user's local time). */
export function greetingFor(date: Date): 'Morning' | 'Afternoon' | 'Evening' {
  const h = date.getHours()
  if (h >= 5 && h < 12) return 'Morning'
  if (h >= 12 && h < 18) return 'Afternoon'
  return 'Evening'
}

export type WeekDay = { date: Date; label: string; isToday: boolean }

const LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const

/** The Sunday-to-Saturday week containing `today` (as in the Figma "This week" panel). */
export function currentWeek(today: Date): WeekDay[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay())
  return LABELS.map((label, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    return { date, label, isToday: i === today.getDay() }
  })
}
