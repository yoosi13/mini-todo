// src/proxies/guardedGoalRepository.js
import { goalRepository } from '../utils/goalRepository'

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MONTH_KEY_PATTERN = /^\d{4}-\d{2}$/
const VALID_STATUSES = new Set(['achieved', 'missed', 'none'])

export function createGuardedGoalRepository(targetRepository = goalRepository) {
  function assertUid(uid) {
    if (!uid || typeof uid !== 'string') {
      throw new Error('로그인이 필요합니다.')
    }
  }

  function assertMonthKey(monthKey) {
    if (!MONTH_KEY_PATTERN.test(String(monthKey ?? ''))) {
      throw new Error('월 형식(YYYY-MM)이 올바르지 않습니다.')
    }
  }

  function assertDateStr(dateStr) {
    if (!DATE_KEY_PATTERN.test(String(dateStr ?? ''))) {
      throw new Error('날짜 형식(YYYY-MM-DD)이 올바르지 않습니다.')
    }
  }

  return {
    subscribeGoal(uid, monthKey, onNext, onError) {
      assertUid(uid)
      assertMonthKey(monthKey)
      return targetRepository.subscribeGoal(uid, monthKey, onNext, onError)
    },

    subscribeLogs(uid, monthKey, onNext, onError) {
      assertUid(uid)
      assertMonthKey(monthKey)
      return targetRepository.subscribeLogs(uid, monthKey, onNext, onError)
    },

    saveGoal(uid, monthKey, targetDays, goalTitle = '') {
      assertUid(uid)
      assertMonthKey(monthKey)

      const parsedDays = Number(targetDays)
      if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 31) {
        return Promise.reject(new Error('목표 일수는 1일부터 31일 사이의 정수로 입력하세요.'))
      }

      const trimmedTitle = String(goalTitle ?? '').trim()
      if (trimmedTitle.length > 50) {
        return Promise.reject(new Error('목표 제목은 50자 이내로 입력하세요.'))
      }

      return targetRepository.saveGoal(uid, monthKey, parsedDays, trimmedTitle)
    },

    saveLog(uid, dateStr, achieved, existingNote = '') {
      assertUid(uid)
      assertDateStr(dateStr)

      if (typeof achieved !== 'boolean') {
        return Promise.reject(new Error('달성 여부는 참/거짓 값이어야 합니다.'))
      }

      const noteStr = String(existingNote ?? '')
      if (noteStr.length > 100) {
        return Promise.reject(new Error('메모는 100자 이내여야 합니다.'))
      }

      return targetRepository.saveLog(uid, dateStr, achieved, noteStr)
    },

    deleteLog(uid, dateStr) {
      assertUid(uid)
      assertDateStr(dateStr)
      return targetRepository.deleteLog(uid, dateStr)
    },
  }
}

export const guardedGoalRepository = createGuardedGoalRepository()
export { VALID_STATUSES }