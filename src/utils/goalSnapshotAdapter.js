// src/utils/goalSnapshotAdapter.js

export const goalSnapshotAdapter = {
  // Adaptee: Firestore DocumentSnapshot -> Target: 도메인 monthlyGoal 객체 또는 null
  toMonthlyGoal(docSnap) {
    if (!docSnap || !docSnap.exists()) {
      return null
    }
    const data = docSnap.data() || {}
    return {
      id: docSnap.id,
      yearMonth: data.yearMonth ?? docSnap.id,
      targetDays: Number(data.targetDays ?? 20),
      goalTitle: String(data.goalTitle ?? ''),
    }
  },

  // Adaptee: Firestore QuerySnapshot -> Target: YYYY-MM-DD 키 기반 로그 맵
  toLogsByDate(querySnap) {
    if (!querySnap || !Array.isArray(querySnap.docs)) {
      return {}
    }
    return querySnap.docs.reduce((acc, docItem) => {
      const data = docItem.data() || {}
      const key = data.date || docItem.id
      if (key) {
        acc[key] = {
          id: docItem.id,
          date: key,
          achieved: Boolean(data.achieved),
          ...(data.note ? { note: String(data.note) } : {}),
        }
      }
      return acc
    }, {})
  },
}