import { createContext } from 'react'
import type {
  DemoSettings,
  Installation,
  ToastMessage,
  ToastTone,
} from '../types/domain'

export interface DemoContextValue {
  installations: Installation[]
  selectedInstallation: Installation
  settings: DemoSettings
  persistenceError: boolean
  toast: ToastMessage | null
  addInstallation: (installation: Omit<Installation, 'id' | 'isPrimary' | 'lastPlayed' | 'playtime'>) => void
  selectInstallation: (id: string) => void
  updateSettings: (next: Partial<DemoSettings>) => void
  notify: (message: string, tone?: ToastTone) => void
  clearToast: () => void
}

export const DemoContext = createContext<DemoContextValue | null>(null)
