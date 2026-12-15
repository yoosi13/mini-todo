import { getMonthKey } from './goalMetrics'

function buildEmptyCell(monthKey, index) {
  return {
    type: 'empty',
    key: `empty-${monthKey}-${index}`,
  }
}

function buildDayCell(monthKey, day) {
  const dd = String(day).padStart(2, '0')
  const dateStr = `${monthKey}-${dd}`
  return {
    type: 'day',
    day,
    dateStr,
    key: dateStr,
  }
}

export const goalFactory = {
  createMonthCells(year, monthIndex) {
    const firstDayOfWeek = new Date(year, monthIndex, 1).getDay()
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
    const monthKey = getMonthKey(year, monthIndex)
    const cells = []

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(buildEmptyCell(monthKey, i))
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(buildDayCell(monthKey, day))
    }
    return cells
  },

  createMonthlyGoalPayload(monthKey, targetDays, goalTitle = '') {
    const trimmedTitle = String(goalTitle ?? '').trim()
    return {
      yearMonth: monthKey,
      targetDays: Number(targetDays),
      ...(trimmedTitle ? { goalTitle: trimmedTitle } : {}),
    }
  },

  createGoalLogPayload(dateStr, achieved, existingNote = '') {
    const payload = {
      date: dateStr,
      achieved: Boolean(achieved),
    }
    if (existingNote) {
      payload.note = existingNote
    }
    return payload
  },
}