import { useEffect, useState } from 'react'
import { CITIES } from './api.js'

const KEY = 'seatlock:city'
const EVENT = 'seatlock:city-change'

const read = () => {
  const v = localStorage.getItem(KEY)
  return CITIES.includes(v) ? v : CITIES[0]
}

export function useCity() {
  const [city, setCity] = useState(read)
  useEffect(() => {
    const sync = () => setCity(read())
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  const update = (value) => {
    localStorage.setItem(KEY, value)
    window.dispatchEvent(new Event(EVENT))
  }
  return [city, update]
}
