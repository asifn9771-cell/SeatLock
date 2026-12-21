import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import Poster from '../components/Poster.jsx'
import Seat from '../components/Seat.jsx'
import {
  MAX_SEATS, dateKey, getSeats, holdSeats, loadSelection, makeEventId,
  money, parseEventId, quote, saveSelection, simulateTaken, subscribe
} from '../api.js'

const byPosition = (a, b) => (a.row === b.row ? a.number - b.number : a.row.localeCompare(b.row))

function Notice({ notice, onClose, onRetry }) {
  if (!notice) return null
  const tone = notice.type === 'error' || notice.type === 'expired' ? 'border-brand/40 bg-brand-soft' : notice.type === 'offline' ? 'border-warn/50 bg-warn-soft' : 'border-line bg-white'
  return (
    <div role="status" className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${tone}`}>
      <p>
        <strong>{notice.title}</strong> {notice.text}
      </p>
      <div className="flex gap-4">
        {notice.retry && (
          <button onClick={onRetry} className="font-semibold underline underline-offset-2">{notice.retry}</button>
        )}
        <button onClick={onClose} className="font-semibold underline underline-offset-2">Dismiss</button>
      </div>
    </div>
  )
}

export default function Seats() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const info = useMemo(() => parseEventId(eventId), [eventId])
  const { movie, when } = info
  const [seats, setSeats] = useState(null)
  const [selected, setSelected] = useState(() => loadSelection(eventId))
  const [zoom, setZoom] = useState(() => Math.max(40, Math.min(100, Math.floor(((window.innerWidth - 64) / 690) * 10) * 10)))
  const showRef = useRef(null)
  const [live, setLive] = useState(true)
  const [liveBanner, setLiveBanner] = useState(true)
  const [offline, setOffline] = useState(false)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [showtimes, setShowtimes] = useState(false)
  const selectedRef = useRef(selected)
  selectedRef.current = selected

  const refresh = useCallback(async () => {
    if (!parseEventId(eventId).movie) return
    const data = await getSeats(eventId)
    setSeats(data)
    setSelected((cur) => cur.filter((id) => data.find((s) => s.id === id)?.status === 'available'))
  }, [eventId])

  useEffect(() => {
    setSeats(null)
    setSelected(loadSelection(eventId))
    refresh()
  }, [eventId, refresh])

  useEffect(() => {
    if (!showtimes) return undefined
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : showRef.current && !showRef.current.contains(e.target)) setShowtimes(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [showtimes])

  useEffect(() => {
    saveSelection(eventId, selected)
  }, [eventId, selected])

  const applyEvent = useCallback((evt) => {
    setSeats((cur) => cur && cur.map((s) => (evt.seatIds.includes(s.id)
      ? { ...s, status: evt.type === 'held' ? 'held' : 'available', owner: evt.type === 'held' ? 'other' : null }
      : s)))
    if (evt.type === 'held') {
      const lost = selectedRef.current.filter((id) => evt.seatIds.includes(id))
      if (lost.length) {
        setSelected((cur) => cur.filter((id) => !lost.includes(id)))
        setNotice({ type: 'taken', title: `Seat ${lost.map((id) => id.split(':')[1]).join(', ')} was just taken.`, text: 'We removed it and kept the rest of your order.' })
      }
    }
  }, [])

  useEffect(() => {
    if (!live || offline || !movie) return undefined
    return subscribe(eventId, applyEvent)
  }, [eventId, live, offline, applyEvent])

  const rows = useMemo(() => {
    const map = new Map()
    ;(seats || []).forEach((s) => {
      if (!map.has(s.row)) map.set(s.row, [])
      map.get(s.row).push(s)
    })
    return [...map.entries()]
  }, [seats])

  const chosen = useMemo(() => (seats || []).filter((s) => selected.includes(s.id)).sort(byPosition), [seats, selected])
  const totals = quote(chosen)
  const free = (seats || []).filter((s) => s.status === 'available').length

  const toggle = useCallback((seat) => {
    if (offline) return
    setNotice(null)
    setSelected((cur) => {
      if (cur.includes(seat.id)) return cur.filter((id) => id !== seat.id)
      if (cur.length >= MAX_SEATS) {
        setNotice({ type: 'info', title: `You can book up to ${MAX_SEATS} seats.`, text: 'Remove one to choose another.' })
        return cur
      }
      return [...cur, seat.id]
    })
  }, [offline])

  const hold = async () => {
    if (!chosen.length || offline) return
    if (!user) {
      navigate('/login', { state: { from: `/seats/${eventId}` } })
      return
    }
    setBusy(true)
    try {
      await holdSeats(eventId, selected)
      navigate('/checkout')
    } catch (err) {
      if (err.status === 409) {
        setSelected((cur) => cur.filter((id) => !err.seatIds.includes(id)))
        await refresh()
        setNotice({ type: 'taken', title: 'Some seats were just taken.', text: 'We removed them and kept the rest of your order.' })
      } else {
        setNotice({ type: 'error', title: 'Could not hold seats.', text: err.message })
      }
    } finally {
      setBusy(false)
    }
  }

  const tryState = (name) => {
    if (name === 'taken') {
      const target = chosen[0] || (seats || []).find((s) => s.status === 'available')
      if (!target) return
      simulateTaken(eventId, target.id)
      applyEvent({ type: 'held', seatIds: [target.id] })
      if (!chosen.length) setNotice({ type: 'taken', title: `Seat ${target.seatNumber} was just taken.`, text: 'Pick another seat to continue.' })
    }
    if (name === 'expired') setNotice({ type: 'expired', title: 'Your hold expired.', text: 'Your choices are still here. Hold them again to continue.', retry: 'Retry' })
    if (name === 'offline') {
      setOffline(true)
      setNotice({ type: 'offline', title: 'Connection lost.', text: 'Checkout is paused and your selection is saved on this device.', retry: 'Reconnect' })
    }
  }

  const retry = async () => {
    setOffline(false)
    setNotice(null)
    await refresh()
  }

  const sameDaySlots = movie ? movie.times.map((t) => ({ t, id: makeEventId(movie.id, info.date, t) })) : []

  if (!movie || Number.isNaN(when.getTime())) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold">We could not find that showtime</h1>
        <Link to="/" className="btn btn-brand mt-6">Back to movies</Link>
      </div>
    )
  }

  const dateLabel = when.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const shortDate = when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <div className="page pb-28 pt-6 sm:pt-8 lg:pb-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/" className="underline underline-offset-2 hover:text-ink">Movies</Link>
        <span className="mx-2">/</span>
        <Link to="/" className="underline underline-offset-2 hover:text-ink">{movie.title}</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold text-ink">Select seats</span>
      </nav>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Step 1 of 3 · Seat selection</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tightest sm:text-4xl">Choose your seats</h1>
          <p className="mt-3 text-lg text-muted">
            Screen 04 · {dateLabel} at {info.time} · {seats ? `${free} seats available` : 'Loading seats…'}
          </p>
        </div>
        <div className="relative" ref={showRef}>
          <button className="btn" onClick={() => setShowtimes((v) => !v)} aria-expanded={showtimes}>
            Change showtime
          </button>
          {showtimes && (
            <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-line bg-white p-2 shadow-lg">
              {[0, 1, 2].map((offset) => {
                const d = new Date(`${info.date}T12:00:00`)
                d.setDate(d.getDate() + offset)
                return (
                  <div key={offset} className="p-2">
                    <p className="text-xs font-semibold text-muted">
                      {d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {movie.times.map((t) => {
                        const id = makeEventId(movie.id, dateKey(d), t)
                        return (
                          <Link
                            key={id}
                            to={`/seats/${id}`}
                            onClick={() => setShowtimes(false)}
                            className={`rounded-md border px-2.5 py-1 text-sm font-semibold ${id === eventId ? 'border-brand bg-brand text-white' : 'border-line hover:border-ink'}`}
                          >
                            {t}
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {liveBanner && (
        <div className="panel mt-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <p className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              {live && !offline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${live && !offline ? 'bg-ok' : 'bg-muted'}`} />
            </span>
            <span>
              <strong>Live availability is {live && !offline ? 'on' : 'off'}.</strong>{' '}
              <span className="text-muted">Seats may become unavailable while others are booking.</span>
            </span>
          </p>
          <div className="flex gap-4">
            <button onClick={() => setLive((v) => !v)} className="font-semibold underline underline-offset-2">
              {live ? 'Pause' : 'Resume'}
            </button>
            <button onClick={() => setLiveBanner(false)} className="font-semibold underline underline-offset-2">Dismiss</button>
          </div>
        </div>
      )}

      <Notice notice={notice} onClose={() => setNotice(null)} onRetry={retry} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className="panel overflow-hidden" aria-labelledby="map-title">
          <div className="flex items-center justify-between gap-3 border-b border-line p-4">
            <div>
              <h2 id="map-title" className="text-lg font-bold">Screen 04</h2>
              <p className="text-sm text-muted">Select a seat to add it to your order</p>
            </div>
            <div className="flex items-center overflow-hidden rounded-lg border border-line text-sm font-semibold" role="group" aria-label="Zoom">
              <button className="px-3 py-1.5 hover:bg-cream disabled:opacity-40" onClick={() => setZoom((z) => Math.max(40, z - 10))} disabled={zoom <= 40} aria-label="Zoom out">−</button>
              <span className="w-14 border-x border-line py-1.5 text-center">{zoom}%</span>
              <button className="px-3 py-1.5 hover:bg-cream disabled:opacity-40" onClick={() => setZoom((z) => Math.min(140, z + 10))} disabled={zoom >= 140} aria-label="Zoom in">+</button>
            </div>
          </div>

          <div className="overflow-auto bg-cream/60 p-4 sm:p-6">
            {!seats ? (
              <div className="mx-auto grid w-max gap-2.5 py-6" aria-busy="true" aria-label="Loading seat map">{Array.from({ length: 9 }, (_, r) => (<div key={r} className="flex gap-1.5">{Array.from({ length: 14 }, (_, c) => (<div key={c} className={`h-9 w-9 animate-pulse rounded-t-lg bg-line/70 ${c === 2 || c === 10 ? "mr-4" : ""}`} />))}</div>))}</div>
            ) : (
              <div style={{ zoom: zoom / 100 }} className="mx-auto w-max">
                <div className="mx-auto mb-8 w-[85%]" aria-hidden="true">
                  <svg viewBox="0 0 400 36" className="w-full">
                    <defs>
                      <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#9B1B1B" stopOpacity="0.18" />
                        <stop offset="1" stopColor="#9B1B1B" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M4 30 Q200 -2 396 30 L396 36 Q200 6 4 36Z" fill="url(#glow)" />
                    <path d="M4 30 Q200 -2 396 30" fill="none" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                  <p className="-mt-1 text-center text-[11px] font-bold uppercase tracking-[0.3em] text-muted">Screen</p>
                </div>

                <div className="mb-2 flex pl-[1.875rem] text-[10px] font-semibold uppercase tracking-widest text-muted" aria-hidden="true">
                  <span className="w-[7.5rem] text-center">Left aisle</span>
                  <span className="ml-[1.375rem] w-[20.625rem] text-center">Centre</span>
                  <span className="ml-[1.375rem] w-[7.5rem] text-center">Right aisle</span>
                </div>

                <div className="space-y-2.5" role="grid" aria-label="Seat map">
                  {rows.map(([row, list]) => (
                    <div key={row} role="row" className="flex items-center gap-1.5">
                      <span className="w-6 text-sm font-bold text-muted">{row}</span>
                      {list.map((seat) => (
                        <div key={seat.id} className={`flex ${seat.number === 3 || seat.number === 11 ? 'mr-4' : ''}`}>
                          <Seat seat={seat} selected={selected.includes(seat.id)} onToggle={toggle} />
                        </div>
                      ))}
                      <span className="w-6 pl-1 text-sm font-bold text-muted">{row}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line p-4 text-xs text-muted">
            <Legend swatch="border border-ink/60 bg-white" label="Available" />
            <Legend swatch="border border-brand bg-brand" label="Selected" />
            <Legend swatch="border border-dashed border-muted bg-line/40" label="Held by another" />
            <Legend swatch="hatch border border-line" label="Booked" />
            <span className="ml-auto font-semibold text-ink">Standard {money(movie.price)} · <span className="text-brand">P</span> Premium {money(movie.price + 4)}</span>
          </div>
        </section>

        <aside className="panel lg:sticky lg:top-24" aria-label="Your order">
          <div className="flex gap-4 border-b border-line p-5">
            <div className="h-28 w-[74px] shrink-0 overflow-hidden rounded-md shadow-sm"><Poster movie={movie} showTitle={false} /></div>
            <div className="min-w-0 self-center">
              <p className="eyebrow">Your order</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight">{movie.title}</h2>
              <p className="mt-1 text-sm text-muted">{shortDate} · {info.time}</p>
              <p className="text-sm text-muted">Screen 04 · {movie.language}</p>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <h3 className="font-bold">Seats</h3>
              <span className="text-sm text-muted">{chosen.length} / {MAX_SEATS} maximum</span>
            </div>

            {chosen.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                No seats yet. Pick a seat on the map.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line/70">
                {chosen.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="font-bold">Seat {s.seatNumber}</span>
                    <span className="text-sm capitalize text-muted">{s.seatType}</span>
                    <span className="ml-auto font-semibold tabular-nums">{money(s.price)}</span>
                    <button onClick={() => toggle(s)} className="text-sm font-semibold underline underline-offset-2" aria-label={`Remove seat ${s.seatNumber}`}>Remove</button>
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-muted">
              <div className="flex justify-between"><dt>Tickets</dt><dd className="tabular-nums">{money(totals.tickets)}</dd></div>
              <div className="flex justify-between"><dt>Booking fee</dt><dd className="tabular-nums">{money(totals.fee)}</dd></div>
              <div className="flex justify-between text-lg font-extrabold text-ink"><dt>Total</dt><dd className="tabular-nums">{money(totals.total)}</dd></div>
            </dl>

            <button className="btn btn-brand mt-5 w-full py-3.5 text-base" disabled={!chosen.length || busy || offline} onClick={hold}>
              {busy ? 'Holding seats…' : offline ? 'Checkout paused' : chosen.length ? 'Hold seats & continue' : 'Select seats to continue'}
            </button>
            <p className="mt-3 text-center text-sm text-muted">Seats are held for 5 minutes during checkout.</p>
          </div>
        </aside>
      </div>

      <section className="mt-10" aria-labelledby="states">
        <h2 id="states" className="eyebrow">Prototype states · interruptions stay explicit</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            ['taken', 'Seat just taken', 'Remove the seat and keep the rest of the order.'],
            ['expired', 'Hold expired', 'Keep choices visible and offer a single retry.'],
            ['offline', 'Lost connection', 'Pause checkout and preserve the local selection.']
          ].map(([key, title, text]) => (
            <div key={key} className="panel p-4">
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
              <button className="mt-3 text-sm font-semibold underline underline-offset-2" onClick={() => tryState(key)}>Try state</button>
            </div>
          ))}
        </div>
      </section>

      {chosen.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 shadow-[0_-6px_20px_rgba(26,26,26,0.08)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-4">
            <div className="min-w-0">
              <p className="truncate text-xs text-muted">
                {chosen.length} {chosen.length === 1 ? 'seat' : 'seats'} · {chosen.map((s) => s.seatNumber).join(', ')}
              </p>
              <p className="text-lg font-extrabold tabular-nums">{money(totals.total)}</p>
            </div>
            <button className="btn btn-brand ml-auto shrink-0 px-5 py-3" disabled={busy || offline} onClick={hold}>
              {busy ? 'Holding…' : 'Hold seats'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Legend({ swatch, label }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`h-4 w-4 rounded-t-md ${swatch}`} aria-hidden="true" />
      {label}
    </span>
  )
}
