import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth, setupError } from './firebase'
import { errorMessage } from './errors'
import { useAuth } from './useAuth'
import AuthPanel from './components/AuthPanel.jsx'
import BookmarkBar from './components/BookmarkBar.jsx'
import GoalCalendar from './components/GoalCalendar'
import './calendar.css'
import TodoPanel from './components/TodoPanel.jsx'

export default function App() {
  const { user, ready, message } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [sessionError, setSessionError] = useState('')

  async function logout() {
    if (leaving) return
    setLeaving(true)
    setSessionError('')
    try {
      await signOut(auth)
    } catch (error) {
      setSessionError(errorMessage(error))
    } finally {
      setLeaving(false)
    }
  }

  return (
    <main className="shell">
      <header className="masthead">
        {user ? (
          <div className="masthead-account">
            <span className="account-email">{user.email}</span>
            <button
              type="button"
              className="quiet masthead-logout"
              disabled={leaving}
              onClick={logout}
            >
              로그아웃
            </button>
          </div>
        ) : (
          <span className="masthead-status">SIGN IN</span>
        )}
      </header>

      {setupError ? (
        <section className="panel">
          <h2>Firebase 연결 준비</h2>
          <p>.env.example을 .env.local로 복사한 뒤, Firebase 웹 앱의 설정값 4개를 입력하세요.</p>
          <p>파일을 저장하고 개발 서버를 다시 시작하면 로그인 화면이 나타납니다.</p>
        </section>
      ) : !ready ? (
        <p role="status" className="status-text">로그인 상태를 확인하고 있습니다…</p>
      ) : (
        <>
          {(message || sessionError) && (
            <p role="alert" className="error">
              {message || sessionError}
            </p>
          )}
          {/* 계정이 바뀌면 key도 바뀌어 이전 목록과 입력 상태를 새로 만듭니다. */}
          {user ? (
            <>
              <BookmarkBar key={`bookmarks-${user.uid}`} uid={user.uid} />
              <GoalCalendar key={`calendar-${user.uid}`} uid={user.uid} />
              <TodoPanel key={`todos-${user.uid}`} uid={user.uid} />
            </>
          ) : (
            <AuthPanel />
          )}
        </>
      )}
    </main>
  )
}