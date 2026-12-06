import { createContext, useContext } from 'react'

export type SocialRailTab = 'party' | 'friends' | 'chats'

export const SocialRailContext = createContext<(tab: SocialRailTab) => void>(() => {})

export function useOpenSocialTab() {
  return useContext(SocialRailContext)
}
