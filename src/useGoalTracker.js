// src/useGoalTracker.js
import { useEffect, useState } from 'react'
import { errorMessage } from './errors'
import { getMonthKey, mapGoalLogsByDate } from './utils/goalMetrics'
import { guardedGoalRepository } from './utils/guardedGoalRepository'
import {
  createSaveMonthlyGoalCommand,
  createSetDayStatusCommand,
  useCommandRunner,
} from './utils/goalCommands'

export function useGoalTracker(uid, year, monthIndex) {
  const monthKey = getMonthKey(year, monthIndex)
  const [monthlyGoal, setMonthlyGoal] = useState(null)
  const [logsByDate, setLogsByDate] = useState({})
  const [loading, setLoading] = useState(true)
  const { busy, message, setMessage, dispatch } = useCommandRunner()

  // Observer: Firestore 변경 스냅샷 구독 및 월/사용자 변경 시 해제
  useEffect(() => {
    if (!uid) {
      setMonthlyGoal(null)
      setLogsByDate({})
      setLoading(false)
      return
    }

    setLoading(true)
    setMessage('')

    let goalLoaded = false
    let logsLoaded = false
    const syncLoading = () => {
      if (goalLoaded && logsLoaded) setLoading(false)
    }

    const unsubGoal = guardedGoalRepository.subscribeGoal(
      uid,
      monthKey,
      snap => {
        setMonthlyGoal(snap.exists() ? { id: snap.id, ...snap.data() } : null)
        goalLoaded = true
        syncLoading()
      },
      err => {
        setMessage(errorMessage(err))
        goalLoaded = true
        syncLoading()
      }
    )

    const unsubLogs = guardedGoalRepository.subscribeLogs(
      uid,
      monthKey,
      snap => {
        const rawDocs = snap.docs.map(item => ({ id: item.id, ...item.data() }))
        setLogsByDate(mapGoalLogsByDate(rawDocs))
        logsLoaded = true
        syncLoading()
      },
      err => {
        setMessage(errorMessage(err))
        logsLoaded = true
        syncLoading()
      }
    )

    return () => {
      unsubGoal()
      unsubLogs()
    }
  }, [uid, monthKey, setMessage])

  // Command + Proxy: 명령 객체 생성 후 실행기(dispatch)에 위임
  function saveMonthlyGoal(targetDays, goalTitle = '') {
    if (!uid) {
      setMessage('로그인이 필요합니다.')
      return Promise.resolve(false)
    }

    const command = createSaveMonthlyGoalCommand({
      uid,
      monthKey,
      targetDays,
      goalTitle,
    })
    return dispatch(command)
  }

  function setDayStatus(dateStr, nextStatus, existingLog) {
    if (!uid) {
      setMessage('로그인이 필요합니다.')
      return Promise.resolve(false)
    }

    const command = createSetDayStatusCommand({
      uid,
      dateStr,
      nextStatus,
      existingLog,
    })
    return dispatch(command)
  }

  return {
    monthKey,
    monthlyGoal,
    logsByDate,
    loading,
    busy,
    message,
    saveMonthlyGoal,
    setDayStatus,
  }
}