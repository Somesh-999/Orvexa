import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { Burst, Insights } from './Effects'

const STATUSES = { backlog: 'Backlog', todo: 'To do', in_progress: 'In progress', completed: 'Completed' }
const PRIORITIES = { low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent' }
const COLORS = { low: '#64748b', medium: '#3b82f6', high: '#f59e0b', urgent: '#ef4444' }
const RANK = { urgent: 0, high: 1, medium: 2, low: 3 }
const BLANK = { title: '', description: '', status: 'todo', priority: 'medium', due_date: '' }

const options = map => Object.entries(map).map(([v, label]) => <option key={v} value={v}>{label}</option>)
const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD in your time zone
const isOverdue = t => t.due_date && t.due_date < today() && t.status !== 'completed'

export default function Tasks({ user, onExpired }) {
  const [tasks, setTasks] = useState()
  const [form, setForm] = useState(null) // null = editor closed
  const [view, setView] = useState('board')
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState('newest')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState('')
  const dialog = useRef(null)
  const searchBox = useRef(null)
  const [wins, setWins] = useState(0)

  useEffect(() => {
    const key = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, dialog')) return
      if (e.key === 'n') { e.preventDefault(); setError(''); setForm(BLANK) }
      if (e.key === '/') { e.preventDefault(); searchBox.current.focus() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  const fail = err => (err.status === 401 ? onExpired() : setError(err.message))
  const load = () => api('/tasks').then(setTasks).catch(fail)
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (form && !dialog.current.open) dialog.current.showModal()
    if (!form) dialog.current.close()
  }, [form])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  async function run(action, message) {
    setBusy(true)
    setError('')
    try {
      await action()
      setToast(message)
      await load()
    } catch (err) {
      fail(err)
    }
    setBusy(false)
  }

  function open(task) {
    setError('')
    setForm(task)
  }

  function save(e) {
    e.preventDefault()
    const { id, title, description, status, priority, due_date } = form
    const body = { title, description, status, priority, due_date: due_date || null }
    run(async () => {
      await api(id ? `/tasks/${id}` : '/tasks', id ? 'PATCH' : 'POST', body)
      setForm(null)
    }, id ? 'Changes saved' : 'Task created')
  }

  function remove() {
    if (!confirm(`Delete "${form.title}"?`)) return
    run(async () => {
      await api(`/tasks/${form.id}`, 'DELETE')
      setForm(null)
    }, 'Task deleted')
  }

  const move = (id, status) => {
    if (tasks.find(t => t.id === id)?.status === status || busy) return
    run(async () => {
      await api(`/tasks/${id}`, 'PATCH', { status })
      if (status === 'completed') setWins(w => w + 1)
    }, `Moved to ${STATUSES[status]}`)
  }

  const field = name => ({
    name, className: 'field', value: form?.[name] ?? '',
    onChange: e => setForm({ ...form, [name]: e.target.value }),
  })

  const shown = (tasks || [])
    .filter(t => `${t.title} ${t.description}`.toLowerCase().includes(search.toLowerCase()))
    .filter(t => !priority || t.priority === priority)
    .sort((a, b) =>
      sort === 'due' ? (a.due_date || '9999').localeCompare(b.due_date || '9999')
      : sort === 'priority' ? RANK[a.priority] - RANK[b.priority]
      : b.id - a.id)

  const count = test => (tasks || []).filter(test).length
  const done = count(t => t.status === 'completed')
  const percent = tasks?.length ? Math.round((done / tasks.length) * 100) : 0
  const stats = [
    ['Total', tasks?.length ?? 0], ['In progress', count(t => t.status === 'in_progress')],
    ['Completed', done], ['Overdue', count(isOverdue)],
  ]

  const card = task => (
    <li key={task.id} draggable={view === 'board'} className="card space-y-2 !p-3"
      onDragStart={e => e.dataTransfer.setData('text/plain', task.id)}>
      <button className="block w-full cursor-pointer break-words text-left font-semibold" onClick={() => open(task)}>{task.title}</button>
      {task.description && <p className="line-clamp-2 break-words text-sm text-(--muted)">{task.description}</p>}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full border px-2 py-0.5" style={{ borderColor: COLORS[task.priority] }}>
          <span style={{ color: COLORS[task.priority] }}>●</span> {PRIORITIES[task.priority]}
        </span>
        {task.due_date && <span className={isOverdue(task) ? 'font-semibold text-red-500' : 'text-(--muted)'}>{isOverdue(task) ? 'Overdue' : 'Due'} {task.due_date}</span>}
        <select className="field ml-auto !w-auto !py-1" aria-label={`Status of ${task.title}`} value={task.status} disabled={busy}
          onChange={e => move(task.id, e.target.value)}>{options(STATUSES)}</select>
      </div>
    </li>
  )

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Hello, <span className="gradient-text break-words">{user.name}</span></h1>
          <p className="text-(--muted)">{percent}% complete. Press N for a new task, / to search.</p>
        </div>
        <button className="btn primary" onClick={() => open(BLANK)}>+ New task</button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-sm text-(--muted)">{label}</p>
            <p className="text-3xl font-semibold">{tasks ? value : '–'}</p>
          </div>
        ))}
      </div>
      {tasks && <Insights tasks={tasks} percent={percent} />}

      <div className="flex flex-wrap gap-2">
        <input ref={searchBox} className="field !w-auto min-w-48 flex-1" placeholder="Search tasks" aria-label="Search tasks" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="field !w-auto" aria-label="Filter by priority" value={priority} onChange={e => setPriority(e.target.value)}>
          <option value="">All priorities</option>{options(PRIORITIES)}
        </select>
        <select className="field !w-auto" aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)}>
          {options({ newest: 'Newest first', due: 'Due date', priority: 'Priority' })}
        </select>
        {(search || priority || sort !== 'newest') && <button className="btn" onClick={() => { setSearch(''); setPriority(''); setSort('newest') }}>Clear</button>}
        {['board', 'list'].map(v => (
          <button key={v} className={`btn capitalize ${view === v ? 'primary' : ''}`} aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>
        ))}
      </div>

      {error && !form && <p role="alert" className="panel border-red-500">{error}</p>}

      {!tasks ? (!error && <div className="panel h-40 animate-pulse" aria-label="Loading tasks" />)
      : view === 'board' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {Object.entries(STATUSES).map(([status, label]) => {
            const column = shown.filter(t => t.status === status)
            return (
              <section key={status} className={`reveal panel !p-3 ${over === status ? '!border-(--accent)' : ''}`}
                onDragOver={e => { e.preventDefault(); setOver(status) }}
                onDragLeave={() => setOver('')}
                onDrop={e => { e.preventDefault(); setOver(''); move(Number(e.dataTransfer.getData('text/plain')), status) }}>
                <h2 className="mb-3 flex justify-between font-semibold">{label}<span className="text-(--muted)">{column.length}</span></h2>
                <ul className="min-h-24 space-y-2">{column.map(card)}</ul>
                <button className="btn mt-2 w-full text-sm" onClick={() => open({ ...BLANK, status })}>+ Add task</button>
              </section>
            )
          })}
        </div>
      ) : shown.length ? <ul className="space-y-2">{shown.map(card)}</ul>
      : <p className="panel text-(--muted)">{tasks.length ? 'No tasks match your filters.' : 'No tasks yet. Select “+ New task” to begin.'}</p>}

      <dialog ref={dialog} className="panel !p-5" onClose={() => setForm(null)} aria-label="Task editor">
        {form && (
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
            <h2 className="text-xl font-semibold sm:col-span-3">{form.id ? 'Edit task' : 'New task'}</h2>
            {error && <p role="alert" className="text-red-500 sm:col-span-3">{error}</p>}
            <input {...field('title')} className="field sm:col-span-3" placeholder="What needs doing?" aria-label="Title" required maxLength="160" autoFocus />
            <textarea {...field('description')} className="field sm:col-span-3" rows="4" placeholder="Description (optional)" aria-label="Description" maxLength="5000" />
            <select {...field('status')} aria-label="Status">{options(STATUSES)}</select>
            <select {...field('priority')} aria-label="Priority">{options(PRIORITIES)}</select>
            <input {...field('due_date')} type="date" aria-label="Due date" />
            <div className="flex gap-2 sm:col-span-3">
              {form.id && <button type="button" className="btn text-red-500" disabled={busy} onClick={remove}>Delete</button>}
              <button type="button" className="btn ml-auto" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn primary" disabled={busy}>{form.id ? 'Save changes' : 'Create task'}</button>
            </div>
          </form>
        )}
      </dialog>

      {wins > 0 && <Burst key={wins} />}
      {toast && <p role="status" className="panel fixed bottom-4 right-4 border-(--accent) shadow-xl">✓ {toast}</p>}
    </main>
  )
}
