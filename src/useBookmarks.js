// src/useBookmarks.js
import { useEffect, useRef, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from './firebase'
import { errorMessage } from './errors'

function normalizeBookmarkInput(rawTitle, rawUrl) {
  const title = rawTitle.trim()
  if (!title || title.length > 30) {
    return { error: '북마크 이름은 공백 제외 1~30자로 입력하세요.' }
  }

  let url = rawUrl.trim()
  if (!url || url.length > 300) {
    return { error: 'URL을 1~300자 이내로 입력하세요.' }
  }
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`
  }
  if (/\s/.test(url) || !/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(url)) {
    return { error: 'http:// 또는 https://로 시작하는 올바른 웹 주소를 입력하세요.' }
  }

  return { title, url }
}

export function useBookmarks(uid) {
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const pending = useRef(false)

  useEffect(() => {
    if (!uid) {
      setBookmarks([])
      setLoading(false)
      return
    }
    setBookmarks([])
    setLoading(true)
    setMessage('')

    const bookmarkQuery = query(
      collection(db, 'users', uid, 'bookmarks'),
      orderBy('createdAt', 'asc'),
      limit(24)
    )

    const unsubscribe = onSnapshot(
      bookmarkQuery,
      snapshot => {
        setBookmarks(snapshot.docs.map(item => ({ ...item.data(), id: item.id })))
        setLoading(false)
      },
      error => {
        setMessage(errorMessage(error))
        setLoading(false)
      }
    )

    return unsubscribe
  }, [uid])

  function bookmarkCollection() {
    return collection(db, 'users', uid, 'bookmarks')
  }

  async function run(action) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setMessage('')
    try {
      await action()
      return true
    } catch (error) {
      setMessage(errorMessage(error))
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function addBookmark(rawTitle, rawUrl) {
    const parsed = normalizeBookmarkInput(rawTitle, rawUrl)
    if (parsed.error) {
      setMessage(parsed.error)
      return Promise.resolve(false)
    }
    return run(() =>
      addDoc(bookmarkCollection(), {
        title: parsed.title,
        url: parsed.url,
        createdAt: serverTimestamp(),
      })
    )
  }

  function editBookmark(bookmark, rawTitle, rawUrl) {
    const parsed = normalizeBookmarkInput(rawTitle, rawUrl)
    if (parsed.error) {
      setMessage(parsed.error)
      return Promise.resolve(false)
    }
    return run(() =>
      updateDoc(doc(bookmarkCollection(), bookmark.id), {
        title: parsed.title,
        url: parsed.url,
      })
    )
  }

  function removeBookmark(bookmark) {
    return run(() => deleteDoc(doc(bookmarkCollection(), bookmark.id)))
  }

  return {
    bookmarks,
    loading,
    busy,
    message,
    addBookmark,
    editBookmark,
    removeBookmark,
  }
}