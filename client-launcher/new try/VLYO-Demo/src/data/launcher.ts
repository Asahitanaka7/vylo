import type { Installation, ModLoader } from '../types/domain'

export const initialInstallations: Installation[] = [
  {
    id: 'survival-1211',
    name: 'Survival',
    version: '1.21.1',
    loader: 'Fabric',
    loaderVersion: '0.16.9',
    memoryGb: 4,
    lastPlayed: 'Today, 18:42',
    playtime: '18h 24m',
    isPrimary: true,
  },
  {
    id: 'practice-189',
    name: 'Practice',
    version: '1.8.9',
    loader: 'Vanilla',
    loaderVersion: '—',
    memoryGb: 2,
    lastPlayed: 'Yesterday',
    playtime: '6h 12m',
    isPrimary: false,
  },
]

export const minecraftVersions = ['1.21.1', '1.21', '1.20.4', '1.19.4', '1.8.9']

export const modLoaders: ModLoader[] = ['Vanilla', 'Fabric', 'Forge', 'NeoForge']

export const loaderVersions: Record<ModLoader, string> = {
  Vanilla: '—',
  Fabric: '0.16.9',
  Forge: '52.0.16',
  NeoForge: '21.1.80',
}
