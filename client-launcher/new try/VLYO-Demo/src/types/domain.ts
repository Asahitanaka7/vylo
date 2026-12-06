export type ModLoader = 'Vanilla' | 'Fabric' | 'Forge' | 'NeoForge'

export interface Installation {
  id: string
  name: string
  version: string
  loader: ModLoader
  loaderVersion: string
  memoryGb: number
  lastPlayed: string
  playtime: string
  isPrimary: boolean
}

export type ThemeMode = 'dark' | 'light'

export interface DemoSettings {
  theme: ThemeMode
  accent: string
  memoryGb: number
  resolution: string
  closeToTray: boolean
  startMinimized: boolean
  reducedMotion: boolean
}

export type ToastTone = 'info' | 'success' | 'warning'

export interface ToastMessage {
  id: number
  message: string
  tone: ToastTone
}
