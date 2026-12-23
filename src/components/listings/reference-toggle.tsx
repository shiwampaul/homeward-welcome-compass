
import { useState } from 'react'
import { toast } from 'sonner'
import type { GeoPoint } from '@/lib/types'
import { cn } from '@/lib/utils'

type Mode = 'org' | 'current'

export function useReferencePoint(orgPoint: GeoPoint | null) {
  const [mode, setModeState] = useState<Mode>('org')
  const [current, setCurrent] = useState<GeoPoint | null>(null)
  const [locating, setLocating] = useState(false)

  function setMode(next: Mode) {
    if (next === 'org') return setModeState('org')
    if (current) return setModeState('current')
    if (!navigator.geolocation) {
      toast.error('Location is not available in this browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCurrent({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setModeState('current')
        setLocating(false)
      },
      () => {
        setLocating(false)
        toast.error('Location permission denied. Showing distances from your saved location.')
      },
    )
  }

  return { mode, setMode, locating, point: mode === 'current' ? current : orgPoint }
}

export function ReferenceToggle({
  mode,
  setMode,
  locating,
  orgLabel,
}: {
  mode: Mode
  setMode: (m: Mode) => void
  locating: boolean
  orgLabel: string
}) {
  const options: { value: Mode; label: string }[] = [
    { value: 'org', label: `From ${orgLabel}` },
    { value: 'current', label: locating ? 'Locating…' : 'From my location' },
  ]
  return (
    <div role="radiogroup" aria-label="Measure distance from" className="flex rounded-xl bg-muted p-1 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={mode === o.value}
          onClick={() => setMode(o.value)}
          className={cn(
            'max-w-48 truncate rounded-lg px-3 py-1.5 font-medium transition-colors',
            mode === o.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}
