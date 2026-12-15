function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate()
}

function getElapsedDaysInMonth(year, monthIndex, now = new Date()) {
  const daysInMonth = getDaysInMonth(year, monthIndex)
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  if (year < currentYear || (year === currentYear && monthIndex < currentMonth)) {
    return daysInMonth
  }
  if (year > currentYear || (year === currentYear && monthIndex > currentMonth)) {
    return 0
  }
  return Math.min(daysInMonth, Math.max(1, now.getDate()))
}

function buildProgressResult({ achievedCount, missedCount, denominator, targetDays, basisLabel }) {
  const safeDenominator = Math.max(1, Number(denominator) || 1)
  const safeTarget = Number.isInteger(targetDays) && targetDays >= 1 ? targetDays : 20
  const rate = Math.min(100, Math.round((achievedCount / safeDenominator) * 100))
  const remainingDays = Math.max(0, safeTarget - achievedCount)

  return {
    achievedCount,
    missedCount,
    targetDays: safeTarget,
    denominator: safeDenominator,
    basisLabel,
    rate,
    remainingDays,
    isGoalMet: achievedCount >= safeTarget,
  }
}

// Strategy 객체 집합: 동일한 입력 규격으로 달성률 계산 알고리즘을 교체
export const GOAL_PROGRESS_STRATEGIES = {
  targetDays: {
    key: 'targetDays',
    label: '목표 일수 기준',
    calculate({ achievedCount, missedCount, targetDays }) {
      const safeTarget = Number.isInteger(targetDays) && targetDays >= 1 ? targetDays : 20
      return buildProgressResult({
        achievedCount,
        missedCount,
        denominator: safeTarget,
        targetDays: safeTarget,
        basisLabel: `목표 ${safeTarget}일 기준`,
      })
    },
  },

  elapsedDays: {
    key: 'elapsedDays',
    label: '경과 일수 기준',
    calculate({ achievedCount, missedCount, targetDays, year, monthIndex, now }) {
      const elapsed = getElapsedDaysInMonth(year, monthIndex, now)
      return buildProgressResult({
        achievedCount,
        missedCount,
        denominator: elapsed,
        targetDays,
        basisLabel: `경과 ${elapsed}일 기준`,
      })
    },
  },

  monthDays: {
    key: 'monthDays',
    label: '월 전체 일수 기준',
    calculate({ achievedCount, missedCount, targetDays, year, monthIndex }) {
      const totalDays = getDaysInMonth(year, monthIndex)
      return buildProgressResult({
        achievedCount,
        missedCount,
        denominator: totalDays,
        targetDays,
        basisLabel: `월 ${totalDays}일 기준`,
      })
    },
  },
}

// Context: 선택된 전략(strategyKey)을 실행해 달성률 집계 반환
export function evaluateMonthlyProgress(
  { achievedCount, missedCount, targetDays, year, monthIndex, now },
  strategyKey = 'targetDays'
) {
  const strategy = GOAL_PROGRESS_STRATEGIES[strategyKey] || GOAL_PROGRESS_STRATEGIES.targetDays
  return strategy.calculate({
    achievedCount,
    missedCount,
    targetDays,
    year,
    monthIndex,
    now,
  })
}