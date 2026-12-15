import { useRef, useState } from 'react'
import { errorMessage } from '../errors'
import { guardedGoalRepository } from '../utils/guardedGoalRepository'

export function createSaveMonthlyGoalCommand({ uid, monthKey, targetDays, goalTitle }) {
  return {
    type: 'SAVE_MONTHLY_GOAL',
    execute() {
      return guardedGoalRepository.saveGoal(uid, monthKey, targetDays, goalTitle)
    },
  }
}

export function createSetDayStatusCommand({ uid, dateStr, nextStatus, existingLog }) {
  return {
    type: `SET_DAY_STATUS_${String(nextStatus).toUpperCase()}`,
    execute() {
      if (nextStatus === 'none') {
        if (!existingLog) return Promise.resolve()
        return guardedGoalRepository.deleteLog(uid, dateStr)
      }
      const achieved = nextStatus === 'achieved'
      return guardedGoalRepository.saveLog(uid, dateStr, achieved, existingLog?.note || '')
    },
  }
}

export function useCommandRunner() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pendingRef = useRef(false)

  async function dispatch(command) {
    if (pendingRef.current) return false
    pendingRef.current = true
    setBusy(true)
    setMessage('')

    try {
      await command.execute()
      return true
    } catch (err) {
      setMessage(errorMessage(err))
      return false
    } finally {
      pendingRef.current = false
      setBusy(false)
    }
  }

  return { busy, message, setMessage, dispatch }
}