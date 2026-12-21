import { memo } from 'react'

const base = 'relative flex h-9 w-9 items-center justify-center border text-[11px] font-bold transition duration-150'

function SeatButton({ seat, selected, onToggle }) {
  const premium = seat.seatType === 'premium'
  const label = `Seat ${seat.seatNumber}, ${seat.seatType}, $${seat.price}`
  let cls = 'border-ink/60 bg-white text-ink hover:-translate-y-0.5 hover:border-brand hover:bg-brand-soft'
  let content = seat.number
  let state = 'available'

  if (selected) {
    cls = 'border-brand bg-brand text-white shadow-[0_2px_6px_rgba(155,27,27,0.4)]'
    content = '✓'
    state = 'selected'
  } else if (seat.status === 'booked') {
    cls = 'hatch cursor-not-allowed border-line text-muted'
    content = '×'
    state = 'booked'
  } else if (seat.status === 'held') {
    cls = 'cursor-not-allowed border-dashed border-muted bg-line/40 text-muted'
    content = '/'
    state = 'held by another'
  }

  const disabled = !selected && seat.status !== 'available'

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${label}, ${state}`}
      title={`${seat.seatNumber} · ${premium ? 'Premium' : 'Standard'} · $${seat.price}`}
      onClick={() => onToggle(seat)}
      className={`${base} ${cls} rounded-t-lg rounded-b-sm`}
    >
      {content}
      {premium && !disabled && (
        <span className={`absolute right-0.5 top-0 text-[8px] leading-none ${selected ? 'text-white/80' : 'text-brand'}`}>P</span>
      )}
      <span className={`absolute inset-x-1 -bottom-[3px] h-[3px] rounded-b ${selected ? 'bg-brand-dark' : 'bg-ink/50'}`} aria-hidden="true" />
    </button>
  )
}

export default memo(SeatButton)
