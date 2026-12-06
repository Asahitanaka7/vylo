import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { initialInstallations } from '../data/launcher'
import type {
  DemoSettings,
  Installation,
  ModLoader,
  ToastMessage,
  ToastTone,
} from '../types/domain'
import { DemoContext } from './demo-context'

const storageKey = 'vlyo.launcher.demo.v1'
const loaders: ModLoader[] = ['Vanilla', 'Fabric', 'Forge', 'NeoForge']
const accents = ['#82a6d9', '#6fa6b6', '#78a995', '#c29c70']
const resolutions = ['1280 × 720', '1600 × 900', '1920 × 1080']

const defaultSettings: DemoSettings = {
  theme: 'dark',
  accent: '#82a6d9',
  memoryGb: 4,
  resolution: '1600 × 900',
  closeToTray: false,
  startMinimized: false,
  reducedMotion: false,
}

interface DemoSnapshot {
  version: 1
  installations: Installation[]
  selectedId: string
  settings: DemoSettings
}

interface LoadedDemoState {
  snapshot: DemoSnapshot
  persistenceError: boolean
}

function createDefaultSnapshot(): DemoSnapshot {
  return {
    version: 1,
    installations: initialInstallations.map((installation) => ({ ...installation })),
    selectedId: initialInstallations[0].id,
    settings: { ...defaultSettings },
  }
}

function isInstallation(value: unknown): value is Installation {
  if (!value || typeof value !== 'object') return false
  const installation = value as Installation
  return typeof installation.id === 'string'
    && installation.id.length > 0
    && typeof installation.name === 'string'
    && installation.name.trim().length > 0
    && typeof installation.version === 'string'
    && loaders.includes(installation.loader)
    && typeof installation.loaderVersion === 'string'
    && Number.isInteger(installation.memoryGb)
    && installation.memoryGb >= 2
    && installation.memoryGb <= 12
    && typeof installation.lastPlayed === 'string'
    && typeof installation.playtime === 'string'
    && typeof installation.isPrimary === 'boolean'
}

function isDemoSettings(value: unknown): value is DemoSettings {
  if (!value || typeof value !== 'object') return false
  const settings = value as DemoSettings
  return (settings.theme === 'dark' || settings.theme === 'light')
    && accents.includes(settings.accent)
    && Number.isInteger(settings.memoryGb)
    && settings.memoryGb >= 2
    && settings.memoryGb <= 12
    && resolutions.includes(settings.resolution)
    && typeof settings.closeToTray === 'boolean'
    && typeof settings.startMinimized === 'boolean'
    && typeof settings.reducedMotion === 'boolean'
}

function isDemoSnapshot(value: unknown): value is DemoSnapshot {
  if (!value || typeof value !== 'object') return false
  const snapshot = value as DemoSnapshot
  const installationIds = Array.isArray(snapshot.installations)
    ? snapshot.installations.map((installation) =>
      installation && typeof installation === 'object'
        ? (installation as Installation).id
        : null,
    )
    : []
  return snapshot.version === 1
    && Array.isArray(snapshot.installations)
    && snapshot.installations.length > 0
    && snapshot.installations.every(isInstallation)
    && new Set(installationIds).size === installationIds.length
    && typeof snapshot.selectedId === 'string'
    && isDemoSettings(snapshot.settings)
}

function normalizeSnapshot(snapshot: DemoSnapshot): DemoSnapshot {
  const selectedId = snapshot.installations.some(
    (installation) => installation.id === snapshot.selectedId,
  )
    ? snapshot.selectedId
    : snapshot.installations.find((installation) => installation.isPrimary)?.id
      ?? snapshot.installations[0].id

  return {
    ...snapshot,
    selectedId,
    installations: snapshot.installations.map((installation) => ({
      ...installation,
      isPrimary: installation.id === selectedId,
    })),
  }
}

function loadDemoState(): LoadedDemoState {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { snapshot: createDefaultSnapshot(), persistenceError: false }

    const stored: unknown = JSON.parse(raw)
    if (!isDemoSnapshot(stored)) {
      throw new Error('Stored launcher data did not match the current demo format.')
    }

    return { snapshot: normalizeSnapshot(stored), persistenceError: false }
  } catch (error) {
    console.error('Unable to load launcher demo data. Starting with defaults.', error)
    return { snapshot: createDefaultSnapshot(), persistenceError: true }
  }
}

export function DemoProvider({ children }: PropsWithChildren) {
  const [demoState, setDemoState] = useState(loadDemoState)
  const snapshotRef = useRef(demoState.snapshot)
  const persistenceErrorRef = useRef(demoState.persistenceError)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  const updateSnapshot = useCallback(
    (update: (current: DemoSnapshot) => DemoSnapshot) => {
      const snapshot = normalizeSnapshot(update(snapshotRef.current))
      snapshotRef.current = snapshot

      try {
        localStorage.setItem(storageKey, JSON.stringify(snapshot))
        persistenceErrorRef.current = false
        setDemoState({ snapshot, persistenceError: false })
      } catch (error) {
        console.error('Unable to save launcher demo data to browser storage.', error)
        const shouldNotify = !persistenceErrorRef.current
        persistenceErrorRef.current = true
        setDemoState({ snapshot, persistenceError: true })
        if (shouldNotify) {
          notify('Browser storage is unavailable. Demo changes may not survive a refresh.', 'warning')
        }
      }
    },
    [notify],
  )

  const addInstallation = useCallback(
    (installation: Omit<Installation, 'id' | 'isPrimary' | 'lastPlayed' | 'playtime'>) => {
      const id = `demo-${crypto.randomUUID()}`
      updateSnapshot((current) => ({
        ...current,
        selectedId: id,
        installations: [
          {
            ...installation,
            id,
            isPrimary: true,
            lastPlayed: 'Not played yet',
            playtime: '—',
          },
          ...current.installations,
        ],
      }))
      notify('Demo profile saved in this browser. No game files were downloaded.', 'success')
    },
    [notify, updateSnapshot],
  )

  const selectInstallation = useCallback((id: string) => {
    if (!snapshotRef.current.installations.some((installation) => installation.id === id)) {
      notify('That installation is no longer available.', 'warning')
      return
    }
    updateSnapshot((current) => ({ ...current, selectedId: id }))
    notify('Active demo profile updated.')
  }, [notify, updateSnapshot])

  const updateSettings = useCallback((next: Partial<DemoSettings>) => {
    updateSnapshot((current) => ({
      ...current,
      settings: { ...current.settings, ...next },
    }))
  }, [updateSnapshot])

  const clearToast = useCallback(() => setToast(null), [])

  const { installations, selectedId, settings } = demoState.snapshot
  const selectedInstallation =
    installations.find((installation) => installation.id === selectedId)
      ?? installations[0]

  const value = useMemo(
    () => ({
      installations,
      selectedInstallation,
      settings,
      persistenceError: demoState.persistenceError,
      toast,
      addInstallation,
      selectInstallation,
      updateSettings,
      notify,
      clearToast,
    }),
    [
      installations,
      selectedInstallation,
      settings,
      demoState.persistenceError,
      toast,
      addInstallation,
      selectInstallation,
      updateSettings,
      notify,
      clearToast,
    ],
  )

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}
