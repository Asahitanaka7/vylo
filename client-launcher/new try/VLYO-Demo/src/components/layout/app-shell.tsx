import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useDemo } from '../../lib/use-demo'
import { Sidebar } from './sidebar'
import { RouteLoading } from './route-loading'
import { TitleBar } from './title-bar'

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false)
  const { settings, persistenceError, toast, clearToast } = useDemo()
  const location = useLocation()
  const shellRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const shell = shellRef.current
    if (!shell) return
    shell.style.setProperty('--accent', settings.accent)
    const hex = settings.accent.slice(1)
    if (/^[\da-f]{6}$/i.test(hex)) {
      const channels = [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16))
      shell.style.setProperty('--accent-rgb', channels.join(', '))
    }
  }, [settings.accent])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(clearToast, 3400)
    return () => window.clearTimeout(timer)
  }, [toast, clearToast])

  return (
    <div
      className="app-shell"
      data-theme={settings.theme}
      data-reduced-motion={settings.reducedMotion}
      ref={shellRef}
    >
      <TitleBar />
      <div className="app-body">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
        <main className="main-panel">
          <div className="page-scroll">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                initial={settings.reducedMotion ? false : { opacity: 0, y: 6 }}
                key={`${location.pathname}${location.search}`}
                exit={settings.reducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: settings.reducedMotion ? 0 : 0.18 }}
              >
                <Suspense fallback={<RouteLoading inline />}>
                  <Outlet />
                </Suspense>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="main-status-bar">
            <span
              className={`status-left${persistenceError ? ' status-warning' : ''}`}
              title={persistenceError ? 'Browser storage is unavailable. Changes may not survive a refresh.' : undefined}
            >
              <span className="status-dot" />
              {persistenceError ? 'Storage unavailable' : 'Demo ready'}
            </span>
            <span className="status-note">Standalone UI · No launcher engine connected</span>
            <span className="status-version">VLYO CLIENT <b>0.1.0</b></span>
          </div>
        </main>
      </div>
      {toast && (
        <div aria-live="polite" className={`toast toast-${toast.tone}`} role="status">
          <span className="toast-indicator" />
          <span>{toast.message}</span>
          <button aria-label="Dismiss notification" onClick={clearToast} title="Dismiss notification" type="button"><X size={14} /></button>
        </div>
      )}
    </div>
  )
}
