import { useState } from 'react'
import { api } from './api'

export default function Auth({ onLogin, notice }) {
  const [isNew, setIsNew] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const body = Object.fromEntries(new FormData(e.target))
    try {
      onLogin(await api(isNew ? '/auth/register' : '/auth/login', 'POST', body))
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="grid items-center gap-8 md:min-h-[70vh] md:grid-cols-2">
    <section className="text-center md:text-left">
      <p className="text-4xl font-bold tracking-tight sm:text-6xl">Plan it. Move it. <span className="gradient-text">Finish it.</span></p>
      <p className="mt-4 text-(--muted)">Your private task board with drag and drop, due dates and weekly progress.</p>
      <div className="scene" aria-hidden="true"><div className="cube">
        {['rotateY(0deg)', 'rotateY(90deg)', 'rotateY(180deg)', 'rotateY(270deg)', 'rotateX(90deg)', 'rotateX(-90deg)'].map(t => <i key={t} style={{ '--t': t }} />)}
      </div></div>
    </section>
    <form onSubmit={submit} className="card mx-auto w-full max-w-sm space-y-3 !p-6">
      <h1 className="text-2xl font-semibold">{isNew ? 'Create your account' : 'Log in'}</h1>
      {(error || notice) && <p role="alert">{error || notice}</p>}
      {isNew && <label className="block">Name<input className="field" name="name" required maxLength="80" /></label>}
      <label className="block">Email<input className="field" name="email" type="email" required /></label>
      <label className="block">Password (8+ characters)<input className="field" name="password" type="password" required minLength="8" maxLength="128" /></label>
      <button className="btn primary w-full" disabled={busy}>{isNew ? 'Create account' : 'Log in'}</button>
      <button type="button" className="underline" onClick={() => { setIsNew(!isNew); setError('') }}>
        {isNew ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
    </main>
  )
}
