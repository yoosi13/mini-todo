// src/useGoalTracker.js
import { useEffect, useRef, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'
import { getMonthKey } from './utils/goalMetrics'

export function useGoalTracker(uid, year, monthIndex) {
  const monthKey = getMonthKey(year, monthIndex)
  const [monthlyGoal, setMonthlyGoal] = useState(null)
  const [logsByDate, setLogsByDate] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pending = useRef(false)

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
        const nextMap = {}
        snap.docs.forEach(item => {
          const data = item.data()
          nextMap[data.date || item.id] = { id: item.id, ...data }
        })
        setLogsByDate(nextMap)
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
  }, [uid, monthKey])

  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try {
      await action()
      return true
    } catch (err) {
      setMessage(errorMessage(err))
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function saveMonthlyGoal(targetDays, goalTitle = '') {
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

    const payload = {
      yearMonth: monthKey,
      targetDays: parsedDays,
      ...(trimmedTitle ? { goalTitle: trimmedTitle } : {}),
    }

    return run(() =>
      setDoc(doc(db, 'users', uid, 'monthlyGoals', monthKey), payload)
    )
  }

  function setDayStatus(dateStr, nextStatus, existingLog) {
    const logRef = doc(db, 'users', uid, 'goalLogs', dateStr)

    if (nextStatus === 'none') {
      if (!existingLog) return Promise.resolve(true)
      return run(() => deleteDoc(logRef))
    }

    const achieved = nextStatus === 'achieved'
    const payload = {
      date: dateStr,
      achieved,
      ...(existingLog?.note ? { note: existingLog.note } : {}),
    }

    return run(() => setDoc(logRef, payload))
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