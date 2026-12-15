import { useEffect, useState } from 'react'
import {
  buildMonthCells,
  calculateMonthlyProgress,
  resolveDayStatus,
} from '../utils/goalMetrics'
import { useGoalTracker } from '../useGoalTracker'
import GoalStatusModal from './GoalStatusModal'

export default function GoalCalendar({ uid }) {
  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonthIndex = today.getMonth()

  const [viewDate, setViewDate] = useState({
    year: currentYear,
    monthIndex: currentMonthIndex,
  })

  const { year, monthIndex } = viewDate
  const isCurrentMonth =
    year === currentYear && monthIndex === currentMonthIndex

  const {
    monthlyGoal,
    logsByDate,
    loading,
    busy,
    message,
    saveMonthlyGoal,
    setDayStatus,
  } = useGoalTracker(uid, year, monthIndex)

  const [selectedDateStr, setSelectedDateStr] = useState(null)
  const [targetInput, setTargetInput] = useState('20')
  const [goalTitleInput, setGoalTitleInput] = useState('')

  useEffect(() => {
    setTargetInput(String(monthlyGoal?.targetDays ?? 20))
    setGoalTitleInput(monthlyGoal?.goalTitle ?? '')
  }, [monthlyGoal])

  function moveMonth(delta) {
    setViewDate(prev => {
      const next = new Date(prev.year, prev.monthIndex + delta, 1)
      return {
        year: next.getFullYear(),
        monthIndex: next.getMonth(),
      }
    })
    setSelectedDateStr(null)
  }

  function goToCurrentMonth() {
    setViewDate({ year: currentYear, monthIndex: currentMonthIndex })
    setSelectedDateStr(null)
  }

  const cells = buildMonthCells(year, monthIndex)
  const progress = calculateMonthlyProgress(
    logsByDate,
    year,
    monthIndex,
    monthlyGoal?.targetDays ?? 20
  )

  async function handleSaveGoal(event) {
    event.preventDefault()
    await saveMonthlyGoal(targetInput, goalTitleInput)
  }

  async function handleSelectStatus(dateStr, nextStatus, existingLog) {
    const ok = await setDayStatus(dateStr, nextStatus, existingLog)
    if (ok) {
      setSelectedDateStr(null)
    }
  }

  return (
    <section className="panel calendar-panel" aria-label="이달의 목표 및 달성 달력">
      <div className="section-heading">
        <div>
          <h2>{year}년 {monthIndex + 1}월 목표 달력</h2>
          {monthlyGoal?.goalTitle && (
            <p className="goal-subtitle">{monthlyGoal.goalTitle}</p>
          )}
        </div>

        <div className="month-nav-row">
          <div className="month-nav" role="group" aria-label="달 이동">
            <button
              type="button"
              className="quiet month-nav-btn"
              disabled={busy}
              onClick={() => moveMonth(-1)}
            >
              ◀ 이전 달
            </button>
            <button
              type="button"
              className="quiet month-nav-btn"
              disabled={busy || isCurrentMonth}
              onClick={goToCurrentMonth}
            >
              이번 달
            </button>
            <button
              type="button"
              className="quiet month-nav-btn"
              disabled={busy}
              onClick={() => moveMonth(1)}
            >
              다음 달 ▶
            </button>
          </div>
        </div>

        <div className="progress-summary">
          <strong>{progress.rate}%</strong>
          <span>
            {progress.achievedCount}일 달성 / 목표 {progress.targetDays}일
          </span>
        </div>
      </div>

      <div className="progress-bar" aria-hidden="true">
        <div
          className="progress-bar-fill"
          style={{ width: `${progress.rate}%` }}
        />
      </div>

      <p className="calendar-summary">
        {progress.isGoalMet
          ? `${monthIndex + 1}월 목표(${progress.targetDays}일)를 달성했습니다.`
          : `목표까지 ${progress.remainingDays}일 남았습니다. (미달성 ${progress.missedCount}일)`}
      </p>

      <form className="goal-target-form" onSubmit={handleSaveGoal}>
        <label>
          목표 제목
          <input
            type="text"
            value={goalTitleInput}
            onChange={e => setGoalTitleInput(e.target.value)}
            placeholder="예: 매일 코딩·학습"
            maxLength={50}
            disabled={busy}
          />
        </label>
        <label>
          목표 일수
          <input
            type="number"
            min={1}
            max={31}
            value={targetInput}
            onChange={e => setTargetInput(e.target.value)}
            disabled={busy}
          />
        </label>
        <button type="submit" className="primary" disabled={busy}>
          목표 저장
        </button>
      </form>

      {loading ? (
        <p role="status" className="empty">달력 기록을 불러오고 있습니다…</p>
      ) : (
        <div className="calendar-grid" role="grid" aria-label={`${year}년 ${monthIndex + 1}월`}>
          {['일', '월', '화', '수', '목', '금', '토'].map(weekday => (
            <div key={weekday} className="calendar-weekday" role="columnheader">
              {weekday}
            </div>
          ))}

          {cells.map(cell => {
            if (cell.type === 'empty') {
              return (
                <div
                  key={cell.key}
                  className="calendar-cell is-empty"
                  aria-hidden="true"
                />
              )
            }

            const log = logsByDate[cell.dateStr]
            const { status, label } = resolveDayStatus(log)

            return (
              <button
                key={cell.key}
                type="button"
                className={`calendar-cell status-${status}`}
                disabled={busy}
                onClick={() => setSelectedDateStr(cell.dateStr)}
                aria-label={`${cell.day}일 - ${label}`}
              >
                <span className="day-number">{cell.day}</span>
                <span className="status-row">
                  {status !== 'none' && (
                    <span className={`status-dot dot-${status}`} aria-hidden="true" />
                  )}
                  <span className="status-text">{label}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}

      <GoalStatusModal
        dateStr={selectedDateStr}
        currentLog={selectedDateStr ? logsByDate[selectedDateStr] : null}
        busy={busy}
        error={message}
        onSelectStatus={handleSelectStatus}
        onClose={() => setSelectedDateStr(null)}
      />
    </section>
  )
}