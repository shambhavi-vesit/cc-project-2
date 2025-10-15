import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import './style.css'

function getToken(): string | null {
  return localStorage.getItem('token')
}

const API_URL = 'http://localhost:8000/api'

async function api(path: string, options: RequestInit = {}) {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

function Login() {
  const [username, setUsername] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState('')
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const data = await fetch('http://localhost:8000/api/auth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      }).then(r => r.json())
      if (data.access) {
        localStorage.setItem('token', data.access)
        window.location.href = '/'
      } else {
        setError('Invalid credentials')
      }
    } catch (e) {
      setError('Login failed')
    }
  }
  return (
    <div className="container">
      <h2>Login</h2>
      <form onSubmit={onSubmit}>
        <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
        <button type="submit">Login</button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>
    </div>
  )
}

function Assignments() {
  const [assignments, setAssignments] = React.useState<any[]>([])
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [modelAnswer, setModelAnswer] = React.useState('')
  const [maxMarks, setMaxMarks] = React.useState(100)
  const [answerText, setAnswerText] = React.useState('')
  const [selectedId, setSelectedId] = React.useState<number | null>(null)

  async function load() {
    const data = await api('/assignments/')
    setAssignments(data)
  }
  React.useEffect(() => { load() }, [])

  async function createAssignment() {
    await api('/assignments/', {
      method: 'POST',
      body: JSON.stringify({ title, description, model_answer: modelAnswer, max_marks: maxMarks }),
    })
    setTitle(''); setDescription(''); setModelAnswer(''); setMaxMarks(100)
    await load()
  }

  async function submitAnswer() {
    if (!selectedId) return
    await api('/submissions/', {
      method: 'POST',
      body: JSON.stringify({ assignment: selectedId, answer_text: answerText }),
    })
    setAnswerText('')
  }

  function logout() {
    localStorage.removeItem('token'); window.location.href = '/login'
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Assignments</h2>
        <button onClick={logout}>Logout</button>
      </div>
      <div className="grid">
        <div>
          <h3>Create Assignment (Teacher)</h3>
          <input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
          <input placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
          <textarea placeholder="Model Answer" value={modelAnswer} onChange={e => setModelAnswer(e.target.value)} />
          <input type="number" placeholder="Max Marks" value={maxMarks} onChange={e => setMaxMarks(Number(e.target.value))} />
          <button onClick={createAssignment}>Create</button>
        </div>
        <div>
          <h3>Submit Answer (Student)</h3>
          <select value={selectedId ?? ''} onChange={e => setSelectedId(Number(e.target.value))}>
            <option value="" disabled>Select assignment</option>
            {assignments.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <textarea placeholder="Your Answer" value={answerText} onChange={e => setAnswerText(e.target.value)} />
          <button onClick={submitAnswer}>Submit</button>
        </div>
      </div>
      <h3>All Assignments</h3>
      <ul>
        {assignments.map(a => (
          <li key={a.id}>
            <strong>{a.title}</strong> — Max: {a.max_marks}
          </li>
        ))}
      </ul>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = getToken()
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RequireAuth><Assignments /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
