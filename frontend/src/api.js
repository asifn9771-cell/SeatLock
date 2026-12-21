const HOLD_MS = 5 * 60 * 1000
const BOOKING_FEE = 2.5
export const MAX_SEATS = 8
export const CITIES = ['Brooklyn', 'Manhattan', 'Queens', 'Jersey City']

export const MOVIES = [
  { id: 'last-signal', title: 'The Last Signal', language: 'English', genre: 'Drama', format: '2D', duration: 118, rating: 8.4, price: 14, times: ['14:20', '19:40', '21:15'], color: '#2F3B52', poster: '/posters/last-signal.jpg', blurb: 'A radio engineer returns to a remote coast and discovers a transmission that should not exist.' },
  { id: 'night-platform', title: 'Night Platform', language: 'French', genre: 'Thriller', format: '2D', duration: 126, rating: 7.9, price: 12, times: ['16:10', '20:30'], color: '#373459', blurb: 'A station clerk witnesses something on the last train.' },
  { id: 'north-face', title: 'North Face', language: 'English', genre: 'Adventure', format: 'IMAX', duration: 106, rating: 8.1, price: 16, times: ['13:00', '18:10'], color: '#9D3D2E', blurb: 'Three climbers, one storm, and a summit that will not wait.' },
  { id: 'sunday-table', title: 'Sunday Table', language: 'Italian', genre: 'Drama', format: '2D', duration: 102, rating: 7.6, price: 11, times: ['12:15', '17:20'], color: '#A36A30', blurb: 'One family, one long lunch, and everything left unsaid.' },
  { id: 'below-the-line', title: 'Below the Line', language: 'English', genre: 'Documentary', format: '2D', duration: 94, rating: 8.7, price: 12, times: ['15:40', '20:10'], color: '#255E6E', blurb: 'The crews who keep a city running while it sleeps.' },
  { id: 'quiet-inheritance', title: 'A Quiet Inheritance', language: 'Spanish', genre: 'Period', format: '2D', duration: 132, rating: 8.0, price: 13, times: ['14:50', '19:15'], color: '#3A5645', blurb: 'A widow inherits a vineyard and the debts that come with it.' }
]

export const COMING_SOON = [
  { id: 'paper-moon', title: 'Paper Moon', date: '30 May', color: '#6B4E71' },
  { id: 'the-orchard', title: 'The Orchard', date: '06 June', color: '#4D6A3B' },
  { id: 'second-light', title: 'Second Light', date: '14 June', color: '#B5533C' }
]

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J']
const PREMIUM_ROWS = new Set(['G', 'H', 'J'])
const COLS = 14

export const pad = (n) => String(n).padStart(2, '0')
export const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const money = (n) => `$${Number(n).toFixed(2)}`
export const formatDuration = (m) => `${Math.floor(m / 60)}h ${pad(m % 60)}m`
export const makeEventId = (movieId, date, time) => `${movieId}_${date}_${time.replace(':', '-')}`

export function parseEventId(id) {
  const [movieId, date, t] = id.split('_')
  const movie = MOVIES.find((m) => m.id === movieId)
  const time = (t || '').replace('-', ':')
  return { movie, date, time, when: new Date(`${date}T${time}:00`) }
}

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms))

function rng(seed) {
  let h = 2166136261
  for (const c of seed) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const store = {}
const listeners = {}

function build(eventId) {
  const { movie } = parseEventId(eventId)
  const rand = rng(eventId)
  const occupancy = rand()
  const soldOut = occupancy > 0.94
  const mine = read('seatlock:booked', {})[eventId] || []
  const seats = []
  for (const row of ROWS) {
    for (let number = 1; number <= COLS; number++) {
      const x = rand()
      const id = `${eventId}:${row}${number}`
      let status = 'available'
      if (soldOut || mine.includes(id) || x < occupancy * 0.75) status = 'booked'
      else if (x > 0.96) status = 'held'
      const premium = PREMIUM_ROWS.has(row)
      seats.push({
        id,
        row,
        number,
        seatNumber: `${row}${number}`,
        seatType: premium ? 'premium' : 'standard',
        price: movie.price + (premium ? 4 : 0),
        status,
        owner: status === 'held' ? 'other' : null,
        expiresAt: null
      })
    }
  }
  return seats
}

function ensure(eventId) {
  if (!store[eventId]) store[eventId] = build(eventId)
  const now = Date.now()
  for (const s of store[eventId]) {
    if (s.status === 'held' && s.owner === 'me' && s.expiresAt && s.expiresAt <= now) {
      s.status = 'available'
      s.owner = null
      s.expiresAt = null
    }
  }
  return store[eventId]
}

export function getAvailability(eventId) {
  const seats = ensure(eventId)
  const free = seats.filter((s) => s.status === 'available').length
  return { free, total: seats.length, state: free === 0 ? 'sold-out' : free / seats.length < 0.3 ? 'filling' : 'available' }
}

export async function getSeats(eventId) {
  await wait(250)
  return ensure(eventId).map((s) => ({ ...s }))
}

export function subscribe(eventId, handler) {
  const timer = setInterval(() => {
    const seats = ensure(eventId)
    const free = seats.filter((s) => s.status === 'available')
    const taken = seats.filter((s) => s.status === 'held' && s.owner === 'other')
    if (free.length > 3 && (Math.random() < 0.6 || !taken.length)) {
      const seat = free[Math.floor(Math.random() * free.length)]
      seat.status = 'held'
      seat.owner = 'other'
      handler({ type: 'held', seatIds: [seat.id] })
    } else if (taken.length) {
      const seat = taken[Math.floor(Math.random() * taken.length)]
      seat.status = 'available'
      seat.owner = null
      handler({ type: 'released', seatIds: [seat.id] })
    }
  }, 4000)
  return () => clearInterval(timer)
}

export function simulateTaken(eventId, seatId) {
  const seat = ensure(eventId).find((s) => s.id === seatId)
  if (seat) {
    seat.status = 'held'
    seat.owner = 'other'
  }
}

export function quote(seats) {
  const tickets = seats.reduce((sum, s) => sum + s.price, 0)
  const fee = seats.length ? BOOKING_FEE : 0
  return { tickets, fee, total: tickets + fee }
}

export async function holdSeats(eventId, seatIds) {
  await wait(500)
  if (!read('seatlock:user', null)) throw Object.assign(new Error('Log in to hold seats.'), { status: 401 })
  if (!seatIds.length || seatIds.length > MAX_SEATS) {
    throw Object.assign(new Error(`Select between 1 and ${MAX_SEATS} seats.`), { status: 400 })
  }
  const seats = ensure(eventId)
  const wanted = seatIds.map((id) => seats.find((s) => s.id === id)).filter(Boolean)
  const conflicts = wanted.filter((s) => s.status !== 'available')
  if (conflicts.length) {
    throw Object.assign(new Error('One or more selected seats are no longer available.'), {
      status: 409,
      seatIds: conflicts.map((s) => s.id)
    })
  }
  const expiresAt = Date.now() + HOLD_MS
  wanted.forEach((s) => {
    s.status = 'held'
    s.owner = 'me'
    s.expiresAt = expiresAt
  })
  const hold = {
    eventId,
    expiresAt,
    seats: wanted.map((s) => ({ id: s.id, seatNumber: s.seatNumber, seatType: s.seatType, price: s.price }))
  }
  write('seatlock:hold', hold)
  return hold
}

export function getHold() {
  return read('seatlock:hold', null)
}

export async function releaseSeats(eventId, seatIds) {
  const hold = getHold()
  const ids = seatIds || hold?.seats.map((s) => s.id) || []
  ensure(eventId).forEach((s) => {
    if (ids.includes(s.id) && s.owner === 'me') {
      s.status = 'available'
      s.owner = null
      s.expiresAt = null
    }
  })
  localStorage.removeItem('seatlock:hold')
  return { seatIds: ids }
}

export async function confirmBooking(payment) {
  await wait(900)
  const hold = getHold()
  if (!hold || hold.expiresAt <= Date.now()) {
    throw Object.assign(new Error('Your hold expired before payment finished.'), { status: 410 })
  }
  if (payment.number.replace(/\s/g, '').length < 12) {
    throw Object.assign(new Error('Enter a valid card number.'), { status: 400 })
  }
  const user = read('seatlock:user', null)
  const { total, tickets, fee } = quote(hold.seats)
  const booking = {
    id: `SL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    eventId: hold.eventId,
    userId: user?.id,
    seats: hold.seats,
    tickets,
    fee,
    totalPrice: total,
    status: 'confirmed',
    createdAt: new Date().toISOString()
  }
  ensure(hold.eventId).forEach((s) => {
    if (hold.seats.some((h) => h.id === s.id)) {
      s.status = 'booked'
      s.owner = null
      s.expiresAt = null
    }
  })
  const booked = read('seatlock:booked', {})
  booked[hold.eventId] = [...(booked[hold.eventId] || []), ...hold.seats.map((s) => s.id)]
  write('seatlock:booked', booked)
  write('seatlock:bookings', [booking, ...read('seatlock:bookings', [])])
  localStorage.removeItem('seatlock:hold')
  return booking
}

export function listBookings(userId) {
  return read('seatlock:bookings', []).filter((b) => !userId || b.userId === userId)
}

export const loadSelection = (eventId) => read(`seatlock:selection:${eventId}`, [])
export const saveSelection = (eventId, ids) => write(`seatlock:selection:${eventId}`, ids)
