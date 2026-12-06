import { LoaderCircle } from 'lucide-react'

export function RouteLoading({ inline = false }: { inline?: boolean }) {
  return (
    <div
      aria-live="polite"
      className={`route-loading${inline ? ' route-loading-inline' : ''}`}
      role="status"
    >
      <LoaderCircle className="spin" size={18} />
      <span>Loading VLYO view…</span>
    </div>
  )
}
