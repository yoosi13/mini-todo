export const DAY_STATUS_STATES = {
  none: {
    status: 'none',
    label: '미기록',
    nextStatus: 'achieved',
    toCommandAction(dateStr, existingLog) {
      if (!existingLog) return { type: 'NOOP', dateStr }
      return { type: 'DELETE_LOG', dateStr }
    },
  },
  achieved: {
    status: 'achieved',
    label: '달성',
    nextStatus: 'missed',
    toCommandAction(dateStr, existingLog) {
      return {
        type: 'SAVE_LOG',
        dateStr,
        achieved: true,
        note: existingLog?.note || '',
      }
    },
  },
  missed: {
    status: 'missed',
    label: '미달성',
    nextStatus: 'none',
    toCommandAction(dateStr, existingLog) {
      return {
        type: 'SAVE_LOG',
        dateStr,
        achieved: false,
        note: existingLog?.note || '',
      }
    },
  },
}

export function resolveDayStatusState(log) {
  if (!log || typeof log.achieved !== 'boolean') {
    return DAY_STATUS_STATES.none
  }
  return log.achieved ? DAY_STATUS_STATES.achieved : DAY_STATUS_STATES.missed
}

export function getDayStatusStateByKey(statusKey) {
  return DAY_STATUS_STATES[statusKey] || DAY_STATUS_STATES.none
}