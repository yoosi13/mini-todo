// src/components/GoalStatusModal.jsx
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { resolveDayStatus } from '../utils/goalMetrics'
import { useBodyScrollLock } from '../utils/useBodyScrollLock'

export default function GoalStatusModal({
  dateStr,
  currentLog,
  busy = false,
  error = '',
  onSelectStatus,
  onClose,
}) {
  useBodyScrollLock(Boolean(dateStr))

  useEffect(() => {
    if (!dateStr) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [dateStr, busy, onClose])

  if (!dateStr) return null

  const { status, label } = resolveDayStatus(currentLog)

  return createPortal(
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy) onClose()
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-status-modal-title"
        onClick={e => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 id="goal-status-modal-title">{dateStr} 달성 기록</h3>
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={onClose}
            aria-label="팝업 닫기"
          >
            ✕
          </button>
        </div>

        <p className="modal-sub">
          현재 상태: <strong>{label}</strong>
        </p>

        <div className="modal-options">
          <button
            type="button"
            className={`option-btn ${status === 'achieved' ? 'is-selected' : ''}`}
            disabled={busy}
            onClick={() => onSelectStatus(dateStr, 'achieved', currentLog)}
          >
            <span className="status-dot dot-achieved" aria-hidden="true" />
            <span>달성</span>
          </button>

          <button
            type="button"
            className={`option-btn ${status === 'missed' ? 'is-selected' : ''}`}
            disabled={busy}
            onClick={() => onSelectStatus(dateStr, 'missed', currentLog)}
          >
            <span className="status-dot dot-missed" aria-hidden="true" />
            <span>미달성</span>
          </button>

          <button
            type="button"
            className={`option-btn ${status === 'none' ? 'is-selected' : ''}`}
            disabled={busy}
            onClick={() => onSelectStatus(dateStr, 'none', currentLog)}
          >
            <span>미기록</span>
          </button>
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>,
    document.body
  )
}