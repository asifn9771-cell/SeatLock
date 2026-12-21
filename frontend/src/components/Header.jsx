import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { CITIES } from '../api.js'
import { useCity } from '../city.js'

export function Logo() {
  return (
    <span className="text-2xl font-extrabold tracking-tightest">
      Seat<span className="text-brand">Lock</span>
    </span>
  )
}

const tab = ({ isActive }) =>
  `rounded-lg border px-3 py-2 text-center text-sm font-semibold transition-colors sm:border-transparent sm:bg-transparent sm:px-2 sm:py-1 sm:text-base ${
    isActive ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-white text-ink hover:border-ink sm:hover:text-brand'
  }`

export default function Header() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState(params.get('q') || '')
  const [city, setCity] = useCity()
  const menuRef = useRef(null)
  const onHome = pathname === '/'

  useEffect(() => {
    setQ(params.get('q') || '')
  }, [params])

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const submit = (e) => {
    e.preventDefault()
    navigate(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : '/')
  }

  return (
    <header className="relative z-30 border-b border-line bg-cream/95 backdrop-blur md:sticky md:top-0">
      <div className="page hdr py-3">
        <Link to="/" className="hdr-logo" aria-label="SeatLock home">
          <Logo />
        </Link>

        <div className="hdr-city">
          <label className="sr-only" htmlFor="city">City</label>
          <select id="city" value={city} onChange={(e) => setCity(e.target.value)} className="select font-semibold">
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <form onSubmit={submit} role="search" className="hdr-search">
          <label className="sr-only" htmlFor="search">Search films, genres or languages</label>
          <input
            id="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search films, genres or languages"
            className="field"
            type="search"
          />
        </form>

        <nav className="hdr-tabs" aria-label="Main">
          <NavLink to="/" end className={(s) => `${tab(s)} ${onHome ? 'sm:hidden' : ''}`}>
            Movies
          </NavLink>
          <NavLink to="/bookings" className={tab}>
            My bookings
          </NavLink>
        </nav>

        <div className="hdr-account">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenu((v) => !v)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-bold uppercase text-white shadow-sm"
                aria-haspopup="menu"
                aria-expanded={menu}
                aria-label="Account menu"
              >
                {user.username.slice(0, 1)}
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-line bg-white p-1 shadow-lg">
                  <div className="border-b border-line px-3 py-2">
                    <p className="truncate text-sm font-semibold">{user.username}</p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    {user.role === 'admin' && <p className="mt-1 text-xs font-semibold text-brand">Admin</p>}
                  </div>
                  <button
                    role="menuitem"
                    className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-cream"
                    onClick={() => {
                      logout()
                      setMenu(false)
                    }}
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" state={{ from: pathname }} className="btn">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
