import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { Logo } from '../components/Header.jsx'

export default function Login() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const { state } = useLocation()
  const from = state?.from || '/'
  const savedSelection = from.startsWith('/seats/')
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') await login(form)
      else await register(form)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link to="/" aria-label="SeatLock home">
        <Logo />
      </Link>
      <div className="panel mt-6 w-full max-w-md p-6 shadow-lg sm:p-8">
        <p className="eyebrow">{isLogin ? 'Welcome back' : 'Create your account'}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tightest">{isLogin ? 'Log in' : 'Sign up'}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {savedSelection
            ? `${isLogin ? 'Log in' : 'Sign up'} to hold these seats. Your selection has been saved.`
            : 'You can browse films and showtimes without an account.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          {!isLogin && (
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-semibold">Username</label>
              <input id="username" className="field" value={form.username} onChange={set('username')} autoComplete="username" required />
            </div>
          )}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label>
            <input id="email" type="email" className="field" value={form.email} onChange={set('email')} autoComplete="email" required />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-semibold">Password</label>
              <button type="button" onClick={() => setShow((v) => !v)} className="text-sm font-semibold underline underline-offset-2">
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="password"
              type={show ? 'text' : 'password'}
              className="field"
              value={form.password}
              onChange={set('password')}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
            />
            {isLogin && (
              <button type="button" className="mt-2 text-sm text-muted underline underline-offset-2 hover:text-ink">
                Forgot password?
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-sm text-brand-dark">
              {error}
            </p>
          )}

          <button className="btn btn-brand w-full py-3 text-base" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          {isLogin ? 'New to SeatLock?' : 'Already have an account?'}{' '}
          <button
            onClick={() => {
              setMode(isLogin ? 'register' : 'login')
              setError('')
            }}
            className="font-semibold text-ink underline underline-offset-2"
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
        <p className="mt-2 text-center text-sm">
          <Link to={savedSelection ? from : '/'} className="font-semibold underline underline-offset-2">
            Continue browsing without logging in
          </Link>
        </p>
      </div>
      <p className="mt-5 max-w-md text-center text-xs text-muted">
        Prototype: use password “seatlock”. Admin: admin@seatlock.com.
      </p>
    </div>
  )
}
