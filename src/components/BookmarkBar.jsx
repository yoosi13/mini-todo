import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useBookmarks } from '../useBookmarks'
import { useBodyScrollLock } from '../utils/useBodyScrollLock'

function getFaviconUrl(rawUrl) {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`
    const { hostname } = new URL(normalized)
    if (!hostname) return ''
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`
  } catch {
    return ''
  }
}

function BookmarkCircleIcon({ item }) {
  const [imgFailed, setImgFailed] = useState(false)
  const faviconUrl = getFaviconUrl(item.url)
  const fallbackText = String(item.title || '?').trim().slice(0, 2).toUpperCase()

  if (!faviconUrl || imgFailed) {
    return (
      <span className="bookmark-fallback" aria-hidden="true">
        {fallbackText}
      </span>
    )
  }

  return (
    <img
      src={faviconUrl}
      alt=""
      className="bookmark-favicon"
      loading="lazy"
      onError={() => setImgFailed(true)}
    />
  )
}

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

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editedTitle, setEditedTitle] = useState('')
  const [editedUrl, setEditedUrl] = useState('')

  useBodyScrollLock(isModalOpen)

  function closeModal() {
    if (busy) return
    setEditingId(null)
    setIsModalOpen(false)
  }

  useEffect(() => {
    if (!isModalOpen) return undefined
    function onKeyDown(e) {
      if (e.key === 'Escape' && !busy) {
        setEditingId(null)
        setIsModalOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isModalOpen, busy])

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
      if (editingId === item.id) {
        setEditingId(null)
      }
      await removeBookmark(item)
    }
  }

  return (
    <section className="panel bookmark-panel" aria-label="즐겨찾기">
      <div className="section-heading bookmark-heading">
        <div className="bookmark-title-group">
          <h2>즐겨찾기</h2>
          <span>{bookmarks.length}개</span>
        </div>
        <button
          type="button"
          className="quiet bookmark-settings-btn"
          onClick={() => setIsModalOpen(true)}
          aria-label="즐겨찾기 설정"
        >
          설정
        </button>
      </div>

      {loading ? (
        <p role="status" className="empty">즐겨찾기를 불러오고 있습니다…</p>
      ) : !bookmarks.length ? (
        <p className="empty">
          자주 쓰는 사이트를 추가해 보세요. 오른쪽 <strong>설정</strong> 버튼에서 관리할 수 있습니다.
        </p>
      ) : (
        <ul className="bookmark-grid">
          {bookmarks.map(item => (
            <li key={item.id} className="bookmark-tile">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="bookmark-link"
                title={`${item.title} (${item.url})`}
              >
                <span className="bookmark-circle" aria-hidden="true">
                  <BookmarkCircleIcon key={`${item.id}-${item.url}`} item={item} />
                </span>
                <span className="bookmark-label">{item.title}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {message && !isModalOpen && (
        <p className="error" role="alert">{message}</p>
      )}

      {isModalOpen &&
        createPortal(
          <div
            className="modal-backdrop bookmark-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bookmark-modal-title"
            onClick={e => {
              if (e.target === e.currentTarget) closeModal()
            }}
          >
            <div
              className="modal-card bookmark-modal-card"
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3 id="bookmark-modal-title">즐겨찾기 설정</h3>
                <button
                  type="button"
                  className="quiet"
                  onClick={closeModal}
                  disabled={busy}
                >
                  닫기
                </button>
              </div>

              <form className="bookmark-modal-add" onSubmit={handleAdd}>
                <label className="sr-only" htmlFor="modal-bookmark-title">북마크 이름</label>
                <input
                  id="modal-bookmark-title"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="사이트 이름 (예: GitHub)"
                  maxLength={30}
                  required
                  disabled={busy}
                />
                <label className="sr-only" htmlFor="modal-bookmark-url">북마크 주소</label>
                <input
                  id="modal-bookmark-url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://github.com"
                  maxLength={300}
                  required
                  disabled={busy}
                />
                <button
                  type="submit"
                  className="primary wide"
                  disabled={busy || !title.trim() || !url.trim()}
                >
                  북마크 추가
                </button>
              </form>

              {message && (
                <p className="error bookmark-modal-error" role="alert">
                  {message}
                </p>
              )}

              <div className="bookmark-manage-list">
                {!bookmarks.length ? (
                  <p className="empty">등록된 북마크가 없습니다.</p>
                ) : (
                  bookmarks.map(item => (
                    <div key={item.id} className="bookmark-manage-row">
                      {editingId === item.id ? (
                        <form
                          className="bookmark-edit-form"
                          onSubmit={e => handleSaveEdit(e, item)}
                        >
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
                            <button
                              type="submit"
                              className="primary"
                              disabled={busy}
                            >
                              저장
                            </button>
                            <button
                              type="button"
                              className="quiet"
                              disabled={busy}
                              onClick={() => setEditingId(null)}
                            >
                              취소
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="bookmark-manage-info">
                            <span className="bookmark-mini-circle" aria-hidden="true">
                              <BookmarkCircleIcon key={`mini-${item.id}-${item.url}`} item={item} />
                            </span>
                            <div className="bookmark-manage-text">
                              <strong>{item.title}</strong>
                              <span>{item.url}</span>
                            </div>
                          </div>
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
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}