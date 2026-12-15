// src/utils/goalCommands.js
import { useRef, useState } from 'react'
import { deleteDoc, doc, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { errorMessage } from '../errors'
import { createGoalLogPayload, createMonthlyGoalPayload } from '../utils/goalMetrics'

// Concrete Command 1: 월간 목표 저장 명령 객체 생성
export function createSaveMonthlyGoalCommand({ uid, monthKey, targetDays, goalTitle }) {
  return {
    type: 'SAVE_MONTHLY_GOAL',
    execute() {
      const payload = createMonthlyGoalPayload(monthKey, targetDays, goalTitle)
      return setDoc(doc(db, 'users', uid, 'monthlyGoals', monthKey), payload)
    },
  }
}

// Concrete Command 2: 일별 달성 상태 변경(달성/미달성/미기록) 명령 객체 생성
export function createSetDayStatusCommand({ uid, dateStr, nextStatus, existingLog }) {
  return {
    type: `SET_DAY_STATUS_${nextStatus.toUpperCase()}`,
    execute() {
      const logRef = doc(db, 'users', uid, 'goalLogs', dateStr)
      if (nextStatus === 'none') {
        if (!existingLog) return Promise.resolve()
        return deleteDoc(logRef)
      }
      const achieved = nextStatus === 'achieved'
      const payload = createGoalLogPayload(dateStr, achieved, existingLog?.note || '')
      return setDoc(logRef, payload)
    },
  }
}

// Invoker: Command 객체를 받아 중복 실행 차단, 로딩 상태, 오류 처리를 일괄 제어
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