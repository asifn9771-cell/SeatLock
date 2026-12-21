export default function Poster({ movie, className = '', showTitle = true }) {
  if (movie.poster) {
    return <img src={movie.poster} alt={`${movie.title} poster`} className={`h-full w-full object-cover ${className}`} loading="lazy" />
  }
  return (
    <div
      className={`relative flex h-full w-full items-end overflow-hidden p-4 ${className}`}
      style={{ background: `linear-gradient(160deg, ${movie.color}, ${movie.color}cc 55%, #00000055)` }}
      role="img"
      aria-label={`${movie.title} poster`}
    >
      <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="72" cy="38" r="26" fill="none" stroke="white" strokeWidth="0.6" />
        <circle cx="72" cy="38" r="16" fill="none" stroke="white" strokeWidth="0.6" />
        <path d="M0 120 Q30 95 60 118 T100 108 V150 H0Z" fill="white" />
      </svg>
      {showTitle && <span className="relative text-xl font-bold leading-tight tracking-tight text-white">{movie.title}</span>}
    </div>
  )
}
