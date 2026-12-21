import { Link } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import Poster from '../components/Poster.jsx'
import { listBookings, money, parseEventId } from '../api.js'

export default function MyBookings() {
  const { user } = useAuth()

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold tracking-tightest">Log in to see your bookings</h1>
        <p className="mt-2 text-muted">Your tickets live in your account.</p>
        <Link to="/login" state={{ from: '/bookings' }} className="btn btn-brand mt-6">Log in</Link>
      </div>
    )
  }

  const bookings = listBookings(user.id)

  return (
    <div className="page py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold tracking-tightest sm:text-4xl">My bookings</h1>
      {bookings.length === 0 ? (
        <div className="panel mt-6 p-10 text-center">
          <p className="text-lg font-bold">No bookings yet</p>
          <p className="mt-1 text-sm text-muted">Pick a film and choose your seats.</p>
          <Link to="/" className="btn btn-brand mt-5">Browse movies</Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
          {bookings.map((b) => {
            const { movie, when, time } = parseEventId(b.eventId)
            return (
              <li key={b.id} className="panel flex gap-4 p-4 sm:gap-6 sm:p-5">
                <div className="h-28 w-[74px] shrink-0 overflow-hidden rounded-md shadow-sm sm:h-32 sm:w-[86px]"><Poster movie={movie} showTitle={false} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-xl font-extrabold tracking-tight">{movie.title}</h2>
                    <span className="rounded-full border border-ok/40 bg-ok-soft px-2.5 py-0.5 text-xs font-semibold capitalize text-ok">{b.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {time} · Screen 04
                  </p>
                  <p className="mt-3 text-sm"><strong>Seats</strong> {b.seats.map((s) => s.seatNumber).join(', ')}</p>
                  <p className="mt-1 text-sm text-muted">Ref {b.id} · {money(b.totalPrice)}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
