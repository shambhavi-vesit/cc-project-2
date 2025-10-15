import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend, ResponsiveContainer } from 'recharts'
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
  const nav = useNavigate()
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const uname = username.trim().toLowerCase()
      const data = await fetch('http://localhost:8000/api/auth/token/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: uname, password }),
      }).then(r => r.json())
      if (data.access) {
        localStorage.setItem('token', data.access)
        nav('/app')
      } else {
        setError('Invalid credentials')
      }
    } catch (e) {
      setError('Login failed')
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-icon">🎓</div>
        <h2 className="auth-title">Login</h2>
        <p className="auth-subtitle">Access your assignments and grades</p>
        <form onSubmit={onSubmit} className="auth-form">
          <input placeholder="Email" value={username} onChange={e => setUsername(e.target.value)} />
          <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit">Sign In</button>
          {error && <p className="error-message">{error}</p>}
        </form>
        <p className="auth-footer">Don't have an account? <Link to="/register" className="auth-link">Register here</Link></p>
      </div>
    </div>
  )
}

function Register() {
  const [fullName, setFullName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [confirm, setConfirm] = React.useState('')
  const [role, setRole] = React.useState<'student' | 'teacher'>('student')
  const [error, setError] = React.useState('')
  const nav = useNavigate()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== confirm) { setError('Passwords do not match'); return }
    try {
      const em = email.trim().toLowerCase()
      const res = await fetch('http://localhost:8000/api/auth/register/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: em, email: em, first_name: fullName, role, password })
      })
      if (!res.ok) throw new Error(await res.text())
      nav('/login')
    } catch (err) {
      setError('Registration failed')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: 520 }}>
        <div className="auth-icon">🎓</div>
        <h2 className="auth-title">Register</h2>
        <p className="auth-subtitle">Create your account</p>
        <form onSubmit={onSubmit} className="auth-form">
          <input placeholder="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} />
          <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <select value={role} onChange={e => setRole(e.target.value as any)}>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
          </select>
          <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          <input placeholder="Confirm Password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} />
          <button type="submit">Create Account</button>
          {error && <p className="error-message">{error}</p>}
        </form>
        <p className="auth-footer">Already have an account? <Link to="/login" className="auth-link">Sign in here</Link></p>
      </div>
    </div>
  )
}

function Assignments() {
  const [assignments, setAssignments] = React.useState<any[]>([])
  const [submissions, setSubmissions] = React.useState<any[]>([])
  const [profile, setProfile] = React.useState<any | null>(null)
  const [submitStatus, setSubmitStatus] = React.useState<string>('')
  const [title, setTitle] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [modelAnswer, setModelAnswer] = React.useState('')
  const [maxMarks, setMaxMarks] = React.useState(100)
  const [answerText, setAnswerText] = React.useState('')
  const [selectedId, setSelectedId] = React.useState<number | null>(null)

  async function load() {
    const [a, s, me] = await Promise.all([
      api('/assignments/'),
      api('/evaluations/'),
      api('/auth/me/'),
    ])
    setAssignments(a)
    if (!selectedId && a && a.length > 0) {
      setSelectedId(a[0].id)
    }
    setSubmissions(s)
    setProfile(me)
  }
  React.useEffect(() => { load() }, [])
  // For teachers, auto-refresh submissions periodically so new student submissions appear
  React.useEffect(() => {
    if (profile?.role !== 'teacher') return
    const id = setInterval(load, 10000)
    return () => clearInterval(id)
  }, [profile?.role])

  async function createAssignment() {
    await api('/assignments/', {
      method: 'POST',
      body: JSON.stringify({ title, description, model_answer: modelAnswer, max_marks: maxMarks }),
    })
    setTitle(''); setDescription(''); setModelAnswer(''); setMaxMarks(100)
    await load()
  }

  async function submitAnswer() {
    if (!selectedId) { setSubmitStatus('Please select an assignment'); return }
    try {
      await api('/submissions/', {
        method: 'POST',
        body: JSON.stringify({ assignment: selectedId, answer_text: answerText }),
      })
      setAnswerText('')
      await load()
      setSubmitStatus('Assignment submitted successfully')
      setTimeout(() => setSubmitStatus(''), 3000)
    } catch (err: any) {
      setSubmitStatus('Failed to submit. Please ensure an assignment is selected and answer is not empty.')
      setTimeout(() => setSubmitStatus(''), 4000)
    }
  }

  function logout() {
    localStorage.removeItem('token'); window.location.href = '/login'
  }

  const isTeacher = profile?.role === 'teacher'
  
  // Analytics data processing
  const submissionsPerAssignment = assignments.map(a => ({
    title: a.title,
    total_submissions: submissions.filter(s => s.submission_info.assignment === a.id).length
  }))
  
  const studentPerformance = React.useMemo(() => {
    const studentMap = new Map<string, { student: string; scores: number[]; avg_score: number }>()
    submissions.forEach(s => {
      const student = s.submission_info.student
      if (!studentMap.has(student)) {
        studentMap.set(student, { student, scores: [], avg_score: 0 })
      }
      studentMap.get(student)!.scores.push(s.final_score ?? s.ai_score)
    })
    return Array.from(studentMap.values()).map(s => ({
      student: s.student,
      avg_score: +(s.scores.reduce((a, b) => a + b, 0) / s.scores.length).toFixed(1)
    }))
  }, [submissions])
  
  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Assignments</h2>
        <button onClick={logout}>Logout</button>
      </div>
      {profile && (
        <div>
          <div className="cards">
            <div className="card">
              <div className="muted">User</div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{profile.username} <span className="badge">{profile.role}</span></div>
            </div>
            <div className="card">
              <div className="muted">Assignments</div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{assignments.length}</div>
            </div>
            <div className="card">
              <div className="muted">Submissions</div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{submissions.length}</div>
            </div>
          </div>
        </div>
      )}
      <div className="grid" style={{ gridTemplateColumns: isTeacher ? '1fr' : '1fr 1fr' }}>
        {isTeacher && (
          <div>
            <h3>Create Assignment (Teacher)</h3>
            <input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
            <input placeholder="Description" value={description} onChange={e => setDescription(e.target.value)} />
            <textarea placeholder="Model Answer" value={modelAnswer} onChange={e => setModelAnswer(e.target.value)} />
            <input type="number" placeholder="Max Marks" value={maxMarks} onChange={e => setMaxMarks(Number(e.target.value))} />
            <button onClick={createAssignment}>Create</button>
          </div>
        )}
        {!isTeacher && (
        <div>
          <h3>Submit Answer (Student)</h3>
          <select value={selectedId ?? ''} onChange={e => setSelectedId(Number(e.target.value))}>
            <option value="" disabled>Select assignment</option>
            {assignments.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          {selectedId && assignments.find(a => a.id === selectedId) && (
            <div className="card" style={{ marginTop: 10, marginBottom: 10 }}>
              <div className="muted">Assignment Question</div>
              <div style={{ marginTop: 8 }}>
                <strong>{assignments.find(a => a.id === selectedId)?.title}</strong>
                {assignments.find(a => a.id === selectedId)?.description && (
                  <div style={{ marginTop: 6, opacity: 0.9 }}>
                    {assignments.find(a => a.id === selectedId)?.description}
                  </div>
                )}
                <div className="muted" style={{ marginTop: 8 }}>Max Marks: {assignments.find(a => a.id === selectedId)?.max_marks}</div>
              </div>
            </div>
          )}
          <textarea placeholder="Your Answer" value={answerText} onChange={e => setAnswerText(e.target.value)} />
          <button onClick={submitAnswer}>Submit</button>
          {submitStatus && <div className="toast">{submitStatus}</div>}
        </div>
        )}
      </div>
      {isTeacher && (
        <>
          <h3>📊 Analytics Dashboard</h3>
          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div className="card">
              <div className="muted" style={{ marginBottom: 12 }}>Submissions per Assignment</div>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={submissionsPerAssignment}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="title" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                  <Bar dataKey="total_submissions" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div className="muted" style={{ marginBottom: 12 }}>Student-wise Performance Trend</div>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={studentPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="student" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="avg_score" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
      <h3>{isTeacher ? 'All Submissions' : 'My Submissions'}</h3>
      {submissions.map((e: any) => (
        <div key={e.id} className="card" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div>
              <strong>{e.submission_info.assignment_title}</strong>
              <div className="muted">Student: {e.submission_info.student}</div>
            </div>
            <div>
              <span className="badge">AI {e.ai_score}</span>{' '}
              <span className="badge">Plag {e.plagiarism_percent}%</span>{' '}
              <span className="badge">Final {e.final_score ?? e.ai_score}</span>
            </div>
          </div>
          {!isTeacher && (
            <div style={{ marginTop: 10 }}>
              <div className="muted">Your Answer</div>
              <textarea value={e.student_answer} readOnly style={{ marginTop: 6 }} />
              {e.feedback && (
                <div style={{ marginTop: 10 }}>
                  <div className="muted">Teacher Feedback</div>
                  <div style={{ marginTop: 6, padding: 12, background: 'rgba(59, 130, 246, 0.1)', borderRadius: 8, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                    {e.feedback}
                  </div>
                </div>
              )}
            </div>
          )}
          {isTeacher && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
              <div>
                <div className="muted">Student Answer</div>
                <textarea value={e.student_answer} readOnly />
              </div>
              <div>
                <div className="muted">Model Answer</div>
                <textarea value={e.model_answer} readOnly />
              </div>
              <div>
                <div className="muted">Final Score</div>
                <input type="number" defaultValue={e.final_score ?? e.ai_score} onBlur={async (ev) => {
                  try {
                    await api(`/evaluations/${e.id}/`, { method: 'PATCH', body: JSON.stringify({ final_score: Number((ev.target as HTMLInputElement).value) }) })
                    await load()
                  } catch (err) {
                    alert('Failed to update score')
                  }
                }} />
              </div>
              <div>
                <div className="muted">Feedback</div>
                <textarea defaultValue={e.feedback || ''} onBlur={async (ev) => {
                  try {
                    await api(`/evaluations/${e.id}/`, { method: 'PATCH', body: JSON.stringify({ feedback: (ev.target as HTMLTextAreaElement).value }) })
                    await load()
                  } catch (err) {
                    alert('Failed to update feedback')
                  }
                }} />
              </div>
            </div>
          )}
        </div>
      ))}
      <h3>All Assignments</h3>
      <div className="card">
        <div className="muted" style={{ marginBottom: 8 }}>Available</div>
        <ul>
          {assignments.map(a => (
            <li key={a.id}>
              <strong>{a.title}</strong> — Max: {a.max_marks}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Home() {
  return (
    <div className="home">
      <div style={{ textAlign:'center', color:'#eef2ff', maxWidth: 900 }}>
        <div style={{ display:'inline-block', padding:'8px 14px', borderRadius:999, background:'rgba(255,255,255,.12)', border:'1px solid rgba(255,255,255,.2)', marginBottom: 16 }}>
          AI‑Powered Education Platform
        </div>
        <h1 style={{ fontSize: 48, lineHeight: 1.1, margin: '8px 0 12px' }}>Transform Assignment Grading with AI</h1>
        <p style={{ opacity:.95, fontSize: 18, marginBottom: 20 }}>Automated grading, plagiarism detection, and personalized learning paths powered by advanced machine learning</p>
        <div style={{ display:'flex', justifyContent:'center', gap: 12 }}>
          <Link to="/login"><button>Student Portal</button></Link>
          <Link to="/login"><button style={{ background:'transparent', border:'1px solid rgba(255,255,255,.45)' }}>Teacher Portal</button></Link>
          <Link to="/register"><button style={{ background:'#10b981' }}>Register</button></Link>
        </div>
      </div>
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
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/app" element={<RequireAuth><Assignments /></RequireAuth>} />
      </Routes>
    </BrowserRouter>
  )
}

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)


