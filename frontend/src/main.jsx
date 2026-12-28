import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { api } from './api'
import Auth from './Auth'
import Tasks from './Tasks'
import { usePointerEffects } from './Effects'
import './index.css'

function App() {
  const [user, setUser] = useState() // undefined = still checking
  const [notice, setNotice] = useState('')
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark')

  usePointerEffects()

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  useEffect(() => {
    api('/auth/me').then(setUser).catch(err => {
      if (err.status !== 401) setNotice(err.message)
      setUser(null)
    })
  }, [])

  function expire() {
    setNotice('Your session ended. Log in again.')
    setUser(null)
  }

  async function logout() {
    try {
      await api('/auth/logout', 'POST')
      setNotice('')
      setUser(null)
    } catch (err) {
      alert(err.message)
    }
  }

  if (user === undefined) return <p className="p-8">Loading…</p>
  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6">
      <header className="mb-6 flex items-center gap-2">
        <strong className="gradient-text mr-auto text-2xl tracking-tight">Orvexa</strong>
        <button className="btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? 'Light' : 'Dark'} theme
        </button>
        {user && <button className="btn" onClick={logout}>Log out</button>}
      </header>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" /> : <Auth onLogin={u => { setNotice(''); setUser(u) }} notice={notice} />} />
        <Route path="/" element={user ? <Tasks user={user} onExpired={expire} /> : <Navigate to="/login" />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
)
