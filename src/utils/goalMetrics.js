import { goalFactory } from './goalFactory'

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
    if (
      /\s/.test(url) ||
      !/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(url)
    ) {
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

// --- Factory 위임 (상세 생성 로직은 src/utils/goalFactory.js의 goalFactory에 캡슐화) ---

export function buildMonthCells(year, monthIndex) {
  return goalFactory.createMonthCells(year, monthIndex)
}

export function createMonthlyGoalPayload(monthKey, targetDays, goalTitle = '') {
  return goalFactory.createMonthlyGoalPayload(monthKey, targetDays, goalTitle)
}

export function createGoalLogPayload(dateStr, achieved, existingNote = '') {
  return goalFactory.createGoalLogPayload(dateStr, achieved, existingNote)
}

// --- Adapter / Mapper: Firestore 문서 배열 -> 날짜 맵 변환 ---

export function mapGoalLogsByDate(docs) {
  return (docs || []).reduce((acc, docItem) => {
    const key = docItem.date || docItem.id
    if (key) acc[key] = { ...docItem }
    return acc
  }, {})
}

// --- 월간 달성률 계산 ---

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