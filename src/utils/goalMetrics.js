// src/utils/goalMetrics.js
export const BOOKMARK_VALIDATION_STRATEGIES = {
  title(rawTitle) {
    const title = String(rawTitle ?? '').trim()
    if (!title || title.length > 30) {
      return { error: '북마크 이름은 공백 제외 1~30자로 입력하세요.' }
    }
    return { value: title }
  },
  url(rawUrl) {
    let url = String(rawUrl ?? '').trim()
    if (!url || url.length > 300) {
      return { error: 'URL을 1~300자 이내로 입력하세요.' }
    }
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`
    }
    if (/\s/.test(url) || !/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(url)) {
      return { error: 'http:// 또는 https://로 시작하는 올바른 웹 주소를 입력하세요.' }
    }
    return { value: url }
  },
}

export function normalizeBookmarkInput(rawTitle, rawUrl) {
  const titleCheck = BOOKMARK_VALIDATION_STRATEGIES.title(rawTitle)
  if (titleCheck.error) return { error: titleCheck.error }

  const urlCheck = BOOKMARK_VALIDATION_STRATEGIES.url(rawUrl)
  if (urlCheck.error) return { error: urlCheck.error }

  return { title: titleCheck.value, url: urlCheck.value }
}

export function resolveDayStatus(log) {
  if (!log || typeof log.achieved !== 'boolean') {
    return { status: 'none', label: '미기록' }
  }
  if (log.achieved) {
    return { status: 'achieved', label: '달성' }
  }
  return { status: 'missed', label: '미달성' }
}

export function getMonthKey(year, monthIndex) {
  const mm = String(monthIndex + 1).padStart(2, '0')
  return `${year}-${mm}`
}

// Factory: 달력 셀 및 Firestore 문서 페이로드 생성
export function buildMonthCells(year, monthIndex) {
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay()
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const monthKey = getMonthKey(year, monthIndex)
  const cells = []

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push({ type: 'empty', key: `empty-${monthKey}-${i}` })
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dd = String(day).padStart(2, '0')
    const dateStr = `${monthKey}-${dd}`
    cells.push({ type: 'day', day, dateStr, key: dateStr })
  }
  return cells
}

export function createMonthlyGoalPayload(monthKey, targetDays, goalTitle = '') {
  const trimmedTitle = String(goalTitle ?? '').trim()
  return {
    yearMonth: monthKey,
    targetDays: Number(targetDays),
    ...(trimmedTitle ? { goalTitle: trimmedTitle } : {}),
  }
}

export function createGoalLogPayload(dateStr, achieved, existingNote = '') {
  return {
    date: dateStr,
    achieved: Boolean(achieved),
    ...(existingNote ? { note: existingNote } : {}),
  }
}

// Adapter/Mapper: Firestore 스냅샷 문서 배열 -> YYYY-MM-DD 맵 변환
export function mapGoalLogsByDate(docs) {
  return (docs || []).reduce((acc, docItem) => {
    const key = docItem.date || docItem.id
    if (key) acc[key] = { ...docItem }
    return acc
  }, {})
}

export function calculateMonthlyProgress(logsByDate, year, monthIndex, targetDays = 20) {
  const prefix = `${getMonthKey(year, monthIndex)}-`
  const safeTarget = Number.isInteger(targetDays) && targetDays >= 1 ? targetDays : 20

  let achievedCount = 0
  let missedCount = 0

  Object.entries(logsByDate || {}).forEach(([dateStr, log]) => {
    if (!dateStr.startsWith(prefix)) return
    if (log?.achieved === true) achievedCount += 1
    else if (log?.achieved === false) missedCount += 1
  })

  const rate = Math.min(100, Math.round((achievedCount / safeTarget) * 100))
  const remainingDays = Math.max(0, safeTarget - achievedCount)

  return {
    achievedCount,
    missedCount,
    targetDays: safeTarget,
    rate,
    remainingDays,
    isGoalMet: achievedCount >= safeTarget,
  }
}