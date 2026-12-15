import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase'
import { createGoalLogPayload, createMonthlyGoalPayload } from '../utils/goalMetrics'

export function createGoalRepository(database = db) {
  function goalDocRef(uid, monthKey) {
    return doc(database, 'users', uid, 'monthlyGoals', monthKey)
  }

  function logDocRef(uid, dateStr) {
    return doc(database, 'users', uid, 'goalLogs', dateStr)
  }

  function monthLogsQuery(uid, monthKey) {
    return query(
      collection(database, 'users', uid, 'goalLogs'),
      where('date', '>=', `${monthKey}-01`),
      where('date', '<=', `${monthKey}-31`)
    )
  }

  return {
    subscribeGoal(uid, monthKey, onNext, onError) {
      return onSnapshot(goalDocRef(uid, monthKey), onNext, onError)
    },
    subscribeLogs(uid, monthKey, onNext, onError) {
      return onSnapshot(monthLogsQuery(uid, monthKey), onNext, onError)
    },
    saveGoal(uid, monthKey, targetDays, goalTitle = '') {
      const payload = createMonthlyGoalPayload(monthKey, targetDays, goalTitle)
      return setDoc(goalDocRef(uid, monthKey), payload)
    },
    saveLog(uid, dateStr, achieved, existingNote = '') {
      const payload = createGoalLogPayload(dateStr, achieved, existingNote)
      return setDoc(logDocRef(uid, dateStr), payload)
    },
    deleteLog(uid, dateStr) {
      return deleteDoc(logDocRef(uid, dateStr))
    },
  }
}

export const goalRepository = createGoalRepository()