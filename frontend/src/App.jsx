import { Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Header from './components/Header.jsx'
import Home from './pages/Home.jsx'
import Seats from './pages/Seats.jsx'
import Login from './pages/Login.jsx'
import Checkout from './pages/Checkout.jsx'
import MyBookings from './pages/MyBookings.jsx'

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (pathname === '/login') {
    return <Login />
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/seats/:eventId" element={<Seats />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="page mt-16 border-t border-line py-8 text-sm text-muted">
        SeatLock · Seats are held for 5 minutes while you check out.
      </footer>
    </div>
  )
}
