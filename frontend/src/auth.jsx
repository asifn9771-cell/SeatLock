import { createContext, useCallback, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)
const KEY = 'seatlock:user'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const login = useCallback(async ({ email, password }) => {
    await wait(400)
    if (!email || password !== 'seatlock') {
      throw new Error('Invalid credentials. Check your email and password.')
    }
    const next = {
      id: email,
      username: email.split('@')[0],
      email,
      role: email === 'admin@seatlock.com' ? 'admin' : 'user'
    }
    localStorage.setItem(KEY, JSON.stringify(next))
    setUser(next)
    return next
  }, [])

  const register = useCallback(async ({ username, email, password }) => {
    await wait(500)
    if (!username || !email || password.length < 6) {
      throw new Error('Enter a username, an email and a password of at least 6 characters.')
    }
    const next = { id: email, username, email, role: 'user' }
    localStorage.setItem(KEY, JSON.stringify(next))
    setUser(next)
    return next
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(KEY)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
