// src/useGoalTracker.js
import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { getMonthKey, mapGoalLogsByDate } from './utils/goalMetrics'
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

  useEffect(() => {
    if (!uid) {
      setMonthlyGoal(null)
      setLogsByDate({})
      setLoading(false)
      return
    }

    setLoading(true)
    setMessage('')

    const goalRef = doc(db, 'users', uid, 'monthlyGoals', monthKey)
    const logsQuery = query(
      collection(db, 'users', uid, 'goalLogs'),
      where('date', '>=', `${monthKey}-01`),
      where('date', '<=', `${monthKey}-31`)
    )

    let goalLoaded = false
    let logsLoaded = false
    const syncLoading = () => {
      if (goalLoaded && logsLoaded) setLoading(false)
    }

    const unsubGoal = onSnapshot(
      goalRef,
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

    const unsubLogs = onSnapshot(
      logsQuery,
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

  function saveMonthlyGoal(targetDays, goalTitle = '') {
    if (!uid) {
      setMessage('로그인이 필요합니다.')
      return Promise.resolve(false)
    }
    const parsedDays = Number(targetDays)
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 31) {
      setMessage('목표 일수는 1일부터 31일 사이의 정수로 입력하세요.')
      return Promise.resolve(false)
    }
    const trimmedTitle = String(goalTitle ?? '').trim()
    if (trimmedTitle.length > 50) {
      setMessage('목표 제목은 50자 이내로 입력하세요.')
      return Promise.resolve(false)
    }

    const command = createSaveMonthlyGoalCommand({
      uid,
      monthKey,
      targetDays: parsedDays,
      goalTitle: trimmedTitle,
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