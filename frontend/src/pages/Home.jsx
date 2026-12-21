import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Poster from '../components/Poster.jsx'
import { useCity } from '../city.js'
import { COMING_SOON, MOVIES, dateKey, formatDuration, getAvailability, makeEventId } from '../api.js'

const TIME_SLOTS = {
  Morning: (h) => h < 12,
  Afternoon: (h) => h >= 12 && h < 17,
  Evening: (h) => h >= 17 && h < 21,
  Night: (h) => h >= 21
}

const chipStyle = {
  available: 'border-ok bg-ok-soft hover:bg-ok hover:text-white',
  filling: 'border-warn bg-warn-soft hover:bg-warn hover:text-white',
  'sold-out': 'cursor-not-allowed border-line bg-cream text-muted line-through'
}
const chipLabel = { available: 'Available', filling: 'Filling fast', 'sold-out': 'Sold out' }

function Select({ label, value, onChange, options }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="select w-full">
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  )
}

export default function Home() {
  const [city] = useCity()
  const [params] = useSearchParams()
  const q = (params.get('q') || '').toLowerCase()
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return d
  }), [])
  const [dayIndex, setDayIndex] = useState(0)
  const [filters, setFilters] = useState({ language: '', genre: '', format: '', time: '' })
  const [sort, setSort] = useState('Popularity')
  const date = dateKey(days[dayIndex])
  const set = (k) => (v) => setFilters((f) => ({ ...f, [k]: v }))

  const unique = (key) => [...new Set(MOVIES.map((m) => m[key]))]

  const list = useMemo(() => {
    const rows = MOVIES.map((m) => ({
      movie: m,
      shows: m.times
        .filter((t) => !filters.time || TIME_SLOTS[filters.time](Number(t.slice(0, 2))))
        .map((t) => {
          const id = makeEventId(m.id, date, t)
          return { id, time: t, ...getAvailability(id) }
        })
    }))
      .filter(({ movie, shows }) =>
        shows.length &&
        (!filters.language || movie.language === filters.language) &&
        (!filters.genre || movie.genre === filters.genre) &&
        (!filters.format || movie.format === filters.format) &&
        (!q || [movie.title, movie.genre, movie.language].some((v) => v.toLowerCase().includes(q)))
      )
    const sorters = {
      Popularity: (a, b) => b.movie.rating - a.movie.rating,
      Price: (a, b) => a.movie.price - b.movie.price,
      Title: (a, b) => a.movie.title.localeCompare(b.movie.title)
    }
    return rows.sort(sorters[sort])
  }, [date, filters, q, sort])

  const featured = MOVIES[0]
  const featuredShow = list.find((r) => r.movie.id === featured.id)?.shows.find((s) => s.state !== 'sold-out')
    || { id: makeEventId(featured.id, dateKey(new Date()), featured.times[0]) }
  const hasFilters = Object.values(filters).some(Boolean) || q

  return (
    <div className="page py-6 sm:py-8">
      <section className="panel flex flex-col overflow-hidden sm:flex-row">
        <div className="h-56 w-full shrink-0 sm:aspect-[2/3] sm:h-auto sm:w-[215px]">
          <Poster movie={featured} className="object-[50%_70%] sm:object-center" />
        </div>
        <div className="flex flex-1 flex-col justify-center p-6 sm:p-8 lg:px-10">
          <p className="eyebrow">Featured this week</p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tightest sm:text-4xl">{featured.title}</h1>
          <p className="mt-3 max-w-[540px] text-base leading-relaxed text-muted">{featured.blurb}</p>
          <p className="mt-3 text-sm font-semibold text-muted">
            {featured.language} · {featured.genre} · {formatDuration(featured.duration)} · Rated {featured.rating}
          </p>
          <div>
            <Link to={`/seats/${featuredShow.id}`} className="btn btn-brand mt-6 px-6 py-3 text-base">
              Book tickets
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="showtimes">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{city} · 6 cinemas</p>
            <h2 id="showtimes" className="mt-1 text-3xl font-extrabold tracking-tightest">Movies and showtimes</h2>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="select py-1.5 font-normal">
              <option>Popularity</option>
              <option>Price</option>
              <option>Title</option>
            </select>
          </label>
        </div>

        <div role="tablist" aria-label="Choose a day" className="panel mt-5 grid grid-cols-7 overflow-hidden">
          {days.map((d, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === dayIndex}
              onClick={() => setDayIndex(i)}
              className={`border-r border-line px-1 py-3 text-center last:border-r-0 ${i === dayIndex ? 'bg-brand text-white' : 'hover:bg-cream'}`}
            >
              <span className="block text-[10px] font-bold uppercase tracking-widest sm:text-[11px]">
                {i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className="block text-lg font-bold">{d.getDate()}</span>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          <Select label="All languages" value={filters.language} onChange={set('language')} options={unique('language')} />
          <Select label="All genres" value={filters.genre} onChange={set('genre')} options={unique('genre')} />
          <Select label="Any format" value={filters.format} onChange={set('format')} options={unique('format')} />
          <Select label="Any time" value={filters.time} onChange={set('time')} options={Object.keys(TIME_SLOTS)} />
          <Link
            to="/"
            onClick={() => setFilters({ language: '', genre: '', format: '', time: '' })}
            className={`btn col-span-2 sm:col-span-4 lg:col-span-1 ${hasFilters ? '' : 'pointer-events-none opacity-50'}`}
          >
            Clear filters
          </Link>
        </div>

        {list.length === 0 ? (
          <div className="panel mt-6 p-10 text-center">
            <p className="text-lg font-bold">No showtimes match these filters</p>
            <p className="mt-1 text-sm text-muted">Clear a filter or pick another day.</p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
            {list.map(({ movie, shows }) => (
              <article key={movie.id} className="panel group flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-lg">
                <div className="aspect-[2/2.4] overflow-hidden">
                  <Poster movie={movie} className="transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold leading-tight tracking-tight">{movie.title}</h3>
                    <span className="text-sm font-bold">{movie.rating}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted">
                    {movie.language} · {movie.genre} · {formatDuration(movie.duration)}
                    {movie.format !== '2D' && ` · ${movie.format}`}
                  </p>
                  <p className="mt-3 text-sm">
                    From <strong>${movie.price}</strong>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {shows.map((s) => {
                      const body = (
                        <>
                          <span className="block text-sm font-bold">{s.time}</span>
                          <span className="block text-[11px] font-semibold">{chipLabel[s.state]}</span>
                        </>
                      )
                      const cls = `rounded-lg border px-2.5 py-1.5 text-left transition-colors ${chipStyle[s.state]}`
                      return s.state === 'sold-out' ? (
                        <span key={s.id} className={cls} aria-label={`${s.time} sold out`}>{body}</span>
                      ) : (
                        <Link key={s.id} to={`/seats/${s.id}`} className={cls}>{body}</Link>
                      )
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14" aria-labelledby="soon">
        <h2 id="soon" className="text-2xl font-extrabold tracking-tightest">Coming soon</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {COMING_SOON.map((m) => (
            <div key={m.id} className="relative flex h-36 items-end overflow-hidden rounded-xl p-4 text-white" style={{ background: m.color }}>
              <svg className="absolute inset-0 h-full w-full opacity-15" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                <circle cx="85" cy="8" r="18" fill="none" stroke="white" strokeWidth="0.5" />
                <circle cx="85" cy="8" r="10" fill="none" stroke="white" strokeWidth="0.5" />
              </svg>
              <div className="relative">
                <h3 className="text-xl font-bold tracking-tight">{m.title}</h3>
                <p className="text-sm opacity-90">In cinemas {m.date}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
