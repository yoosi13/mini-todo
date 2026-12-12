// src/components/BookmarkBar.jsx
import { useState } from 'react'
import { useBookmarks } from '../useBookmarks'

export default function BookmarkBar({ uid }) {
  const {
    bookmarks,
    loading,
    busy,
    message,
    addBookmark,
    editBookmark,
    removeBookmark,
  } = useBookmarks(uid)

  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editedTitle, setEditedTitle] = useState('')
  const [editedUrl, setEditedUrl] = useState('')

  async function handleAdd(event) {
    event.preventDefault()
    if (await addBookmark(title, url)) {
      setTitle('')
      setUrl('')
    }
  }

  function startEdit(item) {
    setEditingId(item.id)
    setEditedTitle(item.title)
    setEditedUrl(item.url)
  }

  async function handleSaveEdit(event, item) {
    event.preventDefault()
    if (await editBookmark(item, editedTitle, editedUrl)) {
      setEditingId(null)
    }
  }

  async function handleRemove(item) {
    if (window.confirm(`“${item.title}” 북마크를 삭제할까요?`)) {
      await removeBookmark(item)
    }
  }

  return (
    <section className="panel bookmark-panel" aria-label="즐겨찾기">
      <div className="section-heading">
        <h2>즐겨찾기</h2>
        <span>{bookmarks.length}개</span>
      </div>

      {loading ? (
        <p role="status" className="empty">즐겨찾기를 불러오고 있습니다…</p>
      ) : !bookmarks.length ? (
        <p className="empty">자주 쓰는 사이트를 북마크로 추가해 보세요.</p>
      ) : (
        <ul className="bookmark-grid">
          {bookmarks.map(item => (
            <li key={item.id} className="bookmark-tile">
              {editingId === item.id ? (
                <form className="bookmark-edit-form" onSubmit={e => handleSaveEdit(e, item)}>
                  <input
                    value={editedTitle}
                    onChange={e => setEditedTitle(e.target.value)}
                    placeholder="이름"
                    maxLength={30}
                    required
                    disabled={busy}
                  />
                  <input
                    value={editedUrl}
                    onChange={e => setEditedUrl(e.target.value)}
                    placeholder="https://example.com"
                    maxLength={300}
                    required
                    disabled={busy}
                  />
                  <div className="bookmark-actions">
                    <button type="submit" className="primary" disabled={busy}>저장</button>
                    <button type="button" className="quiet" disabled={busy} onClick={() => setEditingId(null)}>
                      취소
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="bookmark-link"
                    title={item.url}
                  >
                    <span className="bookmark-icon" aria-hidden="true">
                      {item.title.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="bookmark-label">{item.title}</span>
                  </a>
                  <div className="bookmark-actions">
                    <button
                      type="button"
                      className="quiet"
                      disabled={busy}
                      onClick={() => startEdit(item)}
                      aria-label={`${item.title} 수정`}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      className="quiet danger"
                      disabled={busy}
                      onClick={() => handleRemove(item)}
                      aria-label={`${item.title} 삭제`}
                    >
                      삭제
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <form className="add-form bookmark-add-form" onSubmit={handleAdd}>
        <label className="sr-only" htmlFor="new-bookmark-title">북마크 이름</label>
        <input
          id="new-bookmark-title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="사이트 이름 (예: GitHub)"
          maxLength={30}
          required
          disabled={busy}
        />
        <label className="sr-only" htmlFor="new-bookmark-url">북마크 주소</label>
        <input
          id="new-bookmark-url"
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="https://github.com"
          maxLength={300}
          required
          disabled={busy}
        />
        <button type="submit" className="primary" disabled={busy || !title.trim() || !url.trim()}>
          추가
        </button>
      </form>

      {message && <p className="error" role="alert">{message}</p>}
    </section>
  )
}