import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import Poster from '../components/Poster.jsx'
import { confirmBooking, getHold, money, parseEventId, quote, releaseSeats } from '../api.js'

const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Checkout() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [hold, setHold] = useState(getHold)
  const [booking, setBooking] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [form, setForm] = useState({ name: '', number: '', expiry: '', cvc: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (booking) return undefined
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [booking])

  useEffect(() => {
    if (!user) navigate('/login', { state: { from: '/checkout' }, replace: true })
  }, [user, navigate])

  const info = useMemo(() => (hold ? parseEventId(hold.eventId) : null), [hold])
  const active = booking || hold
  const bookedInfo = booking ? parseEventId(booking.eventId) : info

  if (!active || !bookedInfo) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold tracking-tightest">Nothing to check out</h1>
        <p className="mt-2 text-muted">Pick seats for a showtime first.</p>
        <Link to="/" className="btn btn-brand mt-6">Browse movies</Link>
      </div>
    )
  }

  const { movie, when, time } = bookedInfo
  const seats = booking ? booking.seats : hold.seats
  const totals = booking ? { tickets: booking.tickets, fee: booking.fee, total: booking.totalPrice } : quote(hold.seats)
  const remaining = booking ? 0 : hold.expiresAt - now
  const expired = !booking && remaining <= 0
  const low = remaining < 60000
  const set = (k, fn = (v) => v) => (e) => setForm((f) => ({ ...f, [k]: fn(e.target.value) }))

  const back = async () => {
    await releaseSeats(hold.eventId)
    navigate(`/seats/${hold.eventId}`)
  }

  const pay = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || form.expiry.length < 5 || form.cvc.length < 3) {
      setError('Complete every card field to pay.')
      return
    }
    setBusy(true)
    try {
      setBooking(await confirmBooking(form))
      setHold(null)
    } catch (err) {
      setError(err.message)
      if (err.status === 410) setHold(getHold())
    } finally {
      setBusy(false)
    }
  }

  const ticketSummary = (
    <div className="flex gap-4">
      <div className="h-28 w-[74px] shrink-0 overflow-hidden rounded-md shadow-sm"><Poster movie={movie} showTitle={false} /></div>
      <div className="self-center">
        <h2 className="text-xl font-extrabold tracking-tight">{movie.title}</h2>
        <p className="mt-1 text-sm text-muted">{when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} · {time}</p>
        <p className="text-sm text-muted">Screen 04 · {movie.language}</p>
      </div>
    </div>
  )

  return (
    <div className="page py-6 sm:py-8">
      <p className="eyebrow">{booking ? 'Step 3 of 3 · Confirmation' : 'Step 2 of 3 · Payment'}</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tightest sm:text-4xl">{booking ? 'You are booked' : 'Pay and confirm'}</h1>
      {booking && <p className="mt-3 text-lg text-muted">Booking reference <strong className="text-ink">{booking.id}</strong>. Show it at the cinema.</p>}

      {!booking && (
        <div role="timer" className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${expired ? 'border-brand/40 bg-brand-soft' : low ? 'border-warn/50 bg-warn-soft' : 'border-line bg-white'}`}>
          {expired ? (
            <>
              <p><strong>Your hold expired.</strong> Your seats were released. Pick them again to continue.</p>
              <button className="btn btn-brand" onClick={back}>Retry</button>
            </>
          ) : (
            <>
              <p>Seats held for you. Finish paying before the timer ends.</p>
              <p className="text-2xl font-extrabold tabular-nums">{fmt(remaining)}</p>
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_420px]">
        {booking ? (
          <section className="panel overflow-hidden">
            <div className="bg-ink p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">Admit {seats.length}</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tightest">{seats.map((s) => s.seatNumber).join(', ')}</p>
            </div>
            <div className="relative border-t-2 border-dashed border-line p-6">
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-cream" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-cream" />
              {ticketSummary}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/bookings" className="btn btn-brand">View my bookings</Link>
                <Link to="/" className="btn">Browse more movies</Link>
              </div>
            </div>
          </section>
        ) : (
          <form onSubmit={pay} className="panel space-y-4 p-5 sm:p-6" noValidate>
            <h2 className="text-lg font-bold">Card details</h2>
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">Name on card</label>
              <input id="name" className="field" value={form.name} onChange={set('name')} autoComplete="cc-name" disabled={expired} />
            </div>
            <div>
              <label htmlFor="number" className="mb-1.5 block text-sm font-semibold">Card number</label>
              <input id="number" inputMode="numeric" className="field tabular-nums" placeholder="4242 4242 4242 4242" value={form.number}
                onChange={set('number', (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim())} autoComplete="cc-number" disabled={expired} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="expiry" className="mb-1.5 block text-sm font-semibold">Expiry</label>
                <input id="expiry" inputMode="numeric" className="field" placeholder="MM/YY" value={form.expiry}
                  onChange={set('expiry', (v) => v.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2'))} autoComplete="cc-exp" disabled={expired} />
              </div>
              <div>
                <label htmlFor="cvc" className="mb-1.5 block text-sm font-semibold">CVC</label>
                <input id="cvc" inputMode="numeric" className="field" placeholder="123" value={form.cvc}
                  onChange={set('cvc', (v) => v.replace(/\D/g, '').slice(0, 4))} autoComplete="cc-csc" disabled={expired} />
              </div>
            </div>
            {error && <p role="alert" className="rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-sm text-brand-dark">{error}</p>}
            <div className="flex flex-wrap gap-3 pt-1">
              <button className="btn btn-brand flex-1 py-3 text-base" disabled={busy || expired}>
                {busy ? 'Processing…' : `Pay ${money(totals.total)}`}
              </button>
              <button type="button" className="btn" onClick={back} disabled={busy}>Change seats</button>
            </div>
            <p className="text-xs text-muted">Prototype only. No real payment is taken.</p>
          </form>
        )}

        <aside className="panel p-5" aria-label="Order summary">
          {!booking && <div className="border-b border-line pb-5">{ticketSummary}</div>}
          <ul className={`divide-y divide-line/70 ${booking ? '' : 'pt-3'}`}>
            {seats.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <span className="font-bold">Seat {s.seatNumber}</span>
                <span className="text-sm capitalize text-muted">{s.seatType}</span>
                <span className="ml-auto font-semibold tabular-nums">{money(s.price)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-2 border-t border-line pt-4 text-muted">
            <div className="flex justify-between"><dt>Tickets</dt><dd className="tabular-nums">{money(totals.tickets)}</dd></div>
            <div className="flex justify-between"><dt>Booking fee</dt><dd className="tabular-nums">{money(totals.fee)}</dd></div>
            <div className="flex justify-between text-lg font-extrabold text-ink"><dt>{booking ? 'Paid' : 'Total'}</dt><dd className="tabular-nums">{money(totals.total)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
