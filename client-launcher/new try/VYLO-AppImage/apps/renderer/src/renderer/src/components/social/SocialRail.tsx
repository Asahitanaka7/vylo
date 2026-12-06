import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useInstances } from '@/hooks/use-instances'
import { useT } from '@/i18n'
import { Add, ArrowLeft, ArrowRight, Check, Copy, Info, Newspaper, Radio, Server, Users, X } from '@/components/ui/Icon'
import { FriendsPanel } from '@/components/layout/Sidebar'
import type { SocialRailTab } from './SocialRailContext'
import './social-rail.css'

type MemberStatus = 'ready' | 'needs-setup' | 'installing' | 'joined'

interface PartyMember {
  id: string
  username: string
  status: MemberStatus
  leader?: boolean
}

interface ChatMessage {
  id: number
  author: string
  text: string
  own?: boolean
}

interface DemoConversation {
  id: string
  name: string
  preview: string
  time: string
  initials: string
  isParty?: boolean
}

interface SocialRailProps {
  activeTab: SocialRailTab
  onTabChange: (tab: SocialRailTab) => void
  isOpen: boolean
  onClose: () => void
}

const DEMO_TEAM_CODE = 'VL-7K3M'

function isValidServerAddress(value: string) {
  const address = value.trim()
  if (!address || address.length > 255 || /\s/.test(address)) return false

  let host = address
  let port = ''

  if (address.startsWith('[')) {
    const closingBracket = address.indexOf(']')
    if (closingBracket < 0) return false
    host = address.slice(1, closingBracket)
    const suffix = address.slice(closingBracket + 1)
    if (suffix && !/^:\d+$/.test(suffix)) return false
    port = suffix ? suffix.slice(1) : ''
    if (!/^[\da-f:]+$/i.test(host)) return false
  } else {
    const separator = address.lastIndexOf(':')
    if (separator >= 0) {
      if (address.indexOf(':') !== separator) return false
      host = address.slice(0, separator)
      port = address.slice(separator + 1)
      if (!/^\d+$/.test(port)) return false
    }

    if (!host || host.length > 253) return false
    const labels = host.split('.')
    if (!labels.every(label =>
      label.length > 0 &&
      label.length <= 63 &&
      /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label),
    )) return false
  }

  return !port || (Number(port) >= 1 && Number(port) <= 65535)
}

function statusLabel(status: MemberStatus, t: ReturnType<typeof useT>['vlyoSocial']) {
  if (status === 'ready') return t.ready
  if (status === 'installing') return t.installing
  if (status === 'joined') return t.joined
  return t.needsSetup
}

export function SocialRail({ activeTab, onTabChange, isOpen, onClose }: SocialRailProps) {
  const t = useT()
  const [serverAddress, setServerAddress] = useState('')
  const [members, setMembers] = useState<PartyMember[]>([
    { id: 'self', username: '', status: 'ready', leader: true },
    { id: 'kai', username: 'Kai', status: 'needs-setup' },
  ])
  const [countdown, setCountdown] = useState<number | null>(null)
  const [demoJoined, setDemoJoined] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [showCodeForm, setShowCodeForm] = useState(false)
  const [teamCodeVisible, setTeamCodeVisible] = useState(false)
  const [teamCodeHelpOpen, setTeamCodeHelpOpen] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [message, setMessage] = useState('')
  const [codeMessage, setCodeMessage] = useState('')
  const [chatDraft, setChatDraft] = useState('')
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>(() => ({
    party: [{ id: 1, author: 'Kai', text: t.vlyoSocial.partyChatMessage }],
    kai: [{ id: 2, author: 'You', text: t.vlyoSocial.kaiChatMessage, own: true }],
    riya: [{ id: 3, author: 'Riya', text: t.vlyoSocial.riyaChatMessage }],
    dev: [{ id: 4, author: 'Dev', text: t.vlyoSocial.devChatMessage }],
  }))
  const installTimers = useRef(new Map<string, number>())

  const accountQuery = useQuery({
    queryKey: ['auth', 'active'],
    queryFn: () => api.auth.active(),
    staleTime: 0,
  })
  const instancesQuery = useInstances()
  const account = accountQuery.data ?? null
  const selectedInstance = instancesQuery.data?.find(instance => instance.pinned)
    ?? instancesQuery.data?.find(instance => instance.isInstalled)
    ?? instancesQuery.data?.[0]
  const instanceSetup = selectedInstance
    ? `${selectedInstance.minecraftVersion} · ${selectedInstance.modLoader ?? 'Vanilla'}`
    : null
  const conversations: DemoConversation[] = [
    { id: 'party', name: t.vlyoSocial.partyChat, preview: t.vlyoSocial.partyChatPreview, time: '4:14 PM', initials: '', isParty: true },
    { id: 'kai', name: 'Kai', preview: t.vlyoSocial.kaiChatPreview, time: '3:41 PM', initials: 'K' },
    { id: 'riya', name: 'Riya', preview: t.vlyoSocial.riyaChatPreview, time: '4:16 PM', initials: 'R' },
    { id: 'dev', name: 'Dev', preview: t.vlyoSocial.devChatPreview, time: '3:58 PM', initials: 'D' },
  ]
  const activeConversation = conversations.find(conversation => conversation.id === activeConversationId) ?? null
  const activeChatMessages = activeConversationId ? chatMessages[activeConversationId] ?? [] : []
  const conversationRows = conversations.map(conversation => {
    const messages = chatMessages[conversation.id] ?? []
    const latest = messages[messages.length - 1]
    return {
      ...conversation,
      preview: latest
        ? conversation.isParty || latest.own
          ? `${latest.own ? 'You' : latest.author}: ${latest.text}`
          : latest.text
        : conversation.preview,
    }
  })
  const displayedMembers = members.map(member => member.leader
    ? {
      ...member,
      username: account?.username ?? t.vlyoSocial.noPlayer,
    }
    : member)
  const hasUnpreparedMember = members.some(member => member.status === 'needs-setup' || member.status === 'installing')
  const currentIsLeader = members.some(member => member.id === 'self' && member.leader)

  useEffect(() => {
    if (countdown === null) return
    if (countdown === 0) {
      setCountdown(null)
      setDemoJoined(true)
      setMembers(current => current.map(member => ({ ...member, status: 'joined' })))
      setMessage(t.vlyoSocial.countdownComplete)
      return
    }

    const timer = window.setTimeout(() => {
      setCountdown(value => value === null ? null : value - 1)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [countdown, t.vlyoSocial.countdownComplete])

  useEffect(() => () => {
    installTimers.current.forEach(timer => window.clearTimeout(timer))
    installTimers.current.clear()
  }, [])

  function prepareMember(memberId: string) {
    if (installTimers.current.has(memberId)) return
    setDemoJoined(false)
    setMessage('')
    setMembers(current => current.map(member =>
      member.id === memberId ? { ...member, status: 'installing' } : member,
    ))
    const timer = window.setTimeout(() => {
      installTimers.current.delete(memberId)
      setMembers(current => current.map(member =>
        member.id === memberId ? { ...member, status: 'ready' } : member,
      ))
      setMessage(t.vlyoSocial.setupComplete)
    }, 2200)
    installTimers.current.set(memberId, timer)
  }

  function addDemoFriend() {
    if (members.length >= 5 || members.some(member => member.id === 'mira')) return
    setMembers(current => [...current, {
      id: 'mira',
      username: 'Mira',
      status: 'ready',
    }])
    setInviteOpen(false)
    setMessage(t.vlyoSocial.friendAdded)
  }

  function startCountdown() {
    setMessage('')
    if (!currentIsLeader) return
    if (!isValidServerAddress(serverAddress)) {
      setMessage(t.vlyoSocial.invalidAddress)
      return
    }
    if (!selectedInstance?.isInstalled) {
      setMessage(t.vlyoSocial.noInstallation)
      return
    }
    if (hasUnpreparedMember) {
      setMessage(t.vlyoSocial.prepareMembers)
      return
    }
    setDemoJoined(false)
    setCountdown(5)
  }

  function resetPreview() {
    setDemoJoined(false)
    setMembers(current => current.map(member =>
      member.status === 'joined' ? { ...member, status: 'ready' } : member,
    ))
    setMessage('')
  }

  async function copyTeamCode() {
    if (!currentIsLeader) return
    if (!navigator.clipboard?.writeText) {
      setMessage(t.vlyoSocial.copyFailed)
      return
    }
    try {
      await navigator.clipboard.writeText(DEMO_TEAM_CODE)
      setMessage(t.vlyoSocial.codeCopied)
    } catch {
      setMessage(t.vlyoSocial.copyFailed)
    }
  }

  function checkPartyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCodeMessage(codeInput.trim().toUpperCase() === DEMO_TEAM_CODE
      ? t.vlyoSocial.codeFound
      : t.vlyoSocial.codeNotFound)
  }

  function sendChatMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = chatDraft.trim()
    if (!text || !activeConversationId) return
    setChatMessages(current => ({
      ...current,
      [activeConversationId]: [...(current[activeConversationId] ?? []), {
        id: Date.now(),
        author: account?.username ?? t.vlyoSocial.noPlayer,
        text,
        own: true,
      }],
    }))
    setChatDraft('')
  }

  return (
    <aside
      aria-label={t.vlyoSocial.title}
      className={`social-rail${isOpen ? ' is-open' : ''}`}
    >
      <header className="social-rail-header">
        <div>
          <div className="social-rail-kicker">{t.vlyoSocial.title}</div>
          <span className="social-rail-demo"><span />{t.vlyoSocial.demoBadge}</span>
        </div>
        <button
          aria-label={t.vlyoSocial.closePanel}
          className="social-rail-close"
          onClick={onClose}
          type="button"
        >
          <X size={15} />
        </button>
      </header>

      <section className="social-rail-player">
        <span className="social-rail-avatar" aria-hidden="true">
          {(account?.username ?? '?').slice(0, 1).toUpperCase()}
        </span>
        <span className="social-rail-player-copy">
          <small>{t.vlyoSocial.currentPlayer}</small>
          <strong>
            {accountQuery.isPending
              ? t.vlyoSocial.loadingAccount
              : account?.username ?? t.vlyoSocial.noPlayer}
          </strong>
        </span>
      </section>

      {accountQuery.isError && <p className="social-rail-error" role="alert">{t.vlyoSocial.accountLoadFailed}</p>}

      <div aria-label={t.vlyoSocial.title} className="social-rail-tabs" role="group">
        {([
          { id: 'party', label: t.vlyoSocial.party, icon: Radio },
          { id: 'friends', label: t.vlyoSocial.friends, icon: Users },
          { id: 'chats', label: t.vlyoSocial.chats, icon: Newspaper },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            aria-pressed={activeTab === id}
            className={activeTab === id ? 'is-active' : ''}
            key={id}
            onClick={() => onTabChange(id)}
            type="button"
          >
            <Icon size={14} />
            <span>{label}</span>
            {id === 'party' && <small>{members.length}/5</small>}
          </button>
        ))}
      </div>

      <div className="social-rail-content">
        <section aria-label={t.vlyoSocial.party} className="social-rail-tab-content" hidden={activeTab !== 'party'}>
          <div className="social-rail-section-heading">
            <div>
              <span className="social-rail-eyebrow">{t.vlyoSocial.partyPreview}</span>
              <strong>{t.vlyoSocial.members} · {members.length}/5</strong>
            </div>
            <button
              aria-expanded={inviteOpen}
              className="social-rail-icon-button"
              disabled={!currentIsLeader || members.length >= 5}
              onClick={() => setInviteOpen(value => !value)}
              title={members.length >= 5 ? t.vlyoSocial.partyFull : t.vlyoSocial.invite}
              type="button"
            >
              <Add size={15} />
            </button>
          </div>

          <p className="social-rail-note">{t.vlyoSocial.localOnly}</p>

          <div className="social-rail-card">
            <label htmlFor="social-server-address">
              <span>{t.vlyoSocial.serverAddress}</span>
              <small>{t.vlyoSocial.leaderOnly}</small>
            </label>
            <input
              autoComplete="off"
              id="social-server-address"
              onChange={event => {
                setServerAddress(event.target.value)
                setMessage('')
              }}
              placeholder={t.vlyoSocial.serverPlaceholder}
              readOnly={!currentIsLeader}
              value={serverAddress}
            />
            <div className="social-rail-install">
              <Server size={14} />
              <span>
                <small>{t.vlyoSocial.installation}</small>
                <strong>{selectedInstance ? `${selectedInstance.name} · ${instanceSetup}` : t.vlyoSocial.noInstallation}</strong>
              </span>
              {!selectedInstance?.isInstalled && (
                <Link to="/library" onClick={onClose}>{t.vlyoSocial.manageInstallations}</Link>
              )}
            </div>
          </div>

          {inviteOpen && (
            <div className="social-rail-invite">
              <span>{t.vlyoSocial.invite}</span>
              <button
                disabled={members.length >= 5 || members.some(member => member.id === 'mira')}
                onClick={addDemoFriend}
                type="button"
              >
                <Add size={13} /> Mira <small>{t.vlyoSocial.addDemoFriend}</small>
              </button>
            </div>
          )}

          <div className="social-rail-members">
            <div className="social-rail-eyebrow">{t.vlyoSocial.members}</div>
            {displayedMembers.map(member => (
              <div className="social-rail-member" key={member.id}>
                <span className={`social-rail-avatar social-rail-avatar--${member.status}`} aria-hidden="true">
                  {member.username.slice(0, 1).toUpperCase() || '?'}
                </span>
                <span className="social-rail-member-copy">
                  <strong>{member.username}</strong>
                  <small>{member.leader ? t.vlyoSocial.partyLeader : t.vlyoSocial.partyMember}</small>
                </span>
                <span className={`social-rail-member-status social-rail-member-status--${member.status}`}>
                  {member.status === 'needs-setup' ? (
                    <button onClick={() => prepareMember(member.id)} type="button">{t.vlyoSocial.prepare}</button>
                  ) : (
                    <>
                      <i aria-hidden="true" />
                      {statusLabel(member.status, t.vlyoSocial)}
                    </>
                  )}
                </span>
              </div>
            ))}
            <p className="social-rail-setup-note">{t.vlyoSocial.sameSetup}</p>
          </div>

          {countdown !== null ? (
            <div className="social-rail-countdown" role="status" aria-live="polite">
              <strong>{t.vlyoSocial.countdown(countdown)}</strong>
              <button onClick={() => {
                setCountdown(null)
                setMessage(t.vlyoSocial.countdownCancelled)
              }} type="button">{t.vlyoSocial.cancel}</button>
            </div>
          ) : demoJoined ? (
            <button className="social-rail-primary" onClick={resetPreview} type="button">
              <Check size={15} />{t.vlyoSocial.resetPreview}
            </button>
          ) : (
            <button
              className="social-rail-primary"
              disabled={!currentIsLeader || !serverAddress.trim() || hasUnpreparedMember || !selectedInstance?.isInstalled}
              onClick={startCountdown}
              type="button"
            >
              <Radio size={15} />{t.vlyoSocial.simulateJoin(members.length)}
            </button>
          )}
          {message && <p className="social-rail-feedback" role="status" aria-live="polite">{message}</p>}

          <div className="social-rail-code">
            <div className="social-rail-code-row">
              <span>
                <small>{t.vlyoSocial.teamCode}</small>
                <strong>{teamCodeVisible ? DEMO_TEAM_CODE : '••••••'}</strong>
              </span>
              <div className="social-rail-code-actions">
                <button
                  aria-expanded={teamCodeHelpOpen}
                  aria-label={t.vlyoSocial.teamCodeInfo}
                  onClick={() => setTeamCodeHelpOpen(value => !value)}
                  title={t.vlyoSocial.teamCodeInfo}
                  type="button"
                >
                  <Info size={14} />
                </button>
                <button
                  aria-label={t.vlyoSocial.copyCode}
                  disabled={!currentIsLeader}
                  onClick={() => void copyTeamCode()}
                  title={t.vlyoSocial.copyCode}
                  type="button"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
            {teamCodeHelpOpen && <p className="social-rail-code-help">{t.vlyoSocial.teamCodeHelp}</p>}
            <div className="social-rail-code-links">
              <button
                className="social-rail-text-button"
                disabled={!currentIsLeader}
                onClick={() => setTeamCodeVisible(value => !value)}
                type="button"
              >
                {teamCodeVisible ? t.vlyoSocial.hideTeamCode : t.vlyoSocial.revealTeamCode}
              </button>
              <button className="social-rail-text-button" onClick={() => {
                setShowCodeForm(value => !value)
                setCodeMessage('')
              }} type="button">
                {t.vlyoSocial.joinWithCode}
              </button>
            </div>
            {showCodeForm && (
              <form className="social-rail-code-form" onSubmit={checkPartyCode}>
                <input
                  autoComplete="off"
                  aria-label={t.vlyoSocial.codePlaceholder}
                  onChange={event => setCodeInput(event.target.value)}
                  placeholder={t.vlyoSocial.codePlaceholder}
                  value={codeInput}
                />
                <button disabled={!codeInput.trim()} type="submit">{t.vlyoSocial.checkCode}</button>
                {codeMessage && <span role="status">{codeMessage}</span>}
              </form>
            )}
          </div>

          <p className="social-rail-future-note">{t.vlyoSocial.worldLater}</p>
        </section>

        <section aria-label={t.vlyoSocial.friends} className="social-rail-tab-content" hidden={activeTab !== 'friends'}>
          <p className="social-rail-note">{t.vlyoSocial.localFriends}</p>
          <FriendsPanel />
        </section>

        <section aria-label={t.vlyoSocial.chats} className="social-rail-tab-content social-rail-chat" hidden={activeTab !== 'chats'}>
          <p className="social-rail-note">{t.vlyoSocial.chatPreview}</p>
          {activeConversation ? (
            <div className="social-rail-chat-detail">
              <div className="social-rail-chat-heading">
                <button
                  aria-label={t.vlyoSocial.backToChats}
                  className="social-rail-back"
                  onClick={() => setActiveConversationId(null)}
                  type="button"
                >
                  <ArrowLeft size={14} />
                </button>
                <span className="social-rail-avatar" aria-hidden="true">
                  {activeConversation.isParty ? <Users size={15} /> : activeConversation.initials}
                </span>
                <span><strong>{activeConversation.name}</strong><small>{t.vlyoSocial.demoConversation}</small></span>
              </div>
              <div aria-live="polite" className="social-rail-messages" role="log">
                {activeChatMessages.length === 0 ? (
                  <p className="social-rail-empty">{t.vlyoSocial.noMessages}</p>
                ) : activeChatMessages.map(chat => (
                  <article className={`social-rail-message${chat.own ? ' is-own' : ''}`} key={chat.id}>
                    {!chat.own && <small>{chat.author}</small>}
                    <p>{chat.text}</p>
                  </article>
                ))}
              </div>
              <form className="social-rail-chat-form" onSubmit={sendChatMessage}>
                <input
                  aria-label={t.vlyoSocial.chatPlaceholder}
                  onChange={event => setChatDraft(event.target.value)}
                  placeholder={t.vlyoSocial.chatPlaceholder}
                  value={chatDraft}
                />
                <button aria-label={t.vlyoSocial.send} disabled={!chatDraft.trim()} type="submit">
                  <ArrowRight size={15} />
                </button>
              </form>
            </div>
          ) : (
            <div aria-label={t.vlyoSocial.chats} className="social-rail-conversation-list">
              {conversationRows.map(conversation => (
                <button
                  className="social-rail-conversation"
                  key={conversation.id}
                  onClick={() => setActiveConversationId(conversation.id)}
                  type="button"
                >
                  <span className="social-rail-avatar" aria-hidden="true">
                    {conversation.isParty ? <Users size={15} /> : conversation.initials}
                  </span>
                  <span className="social-rail-conversation-copy">
                    <strong>{conversation.name}</strong>
                    <small>{conversation.preview}</small>
                  </span>
                  <time>{conversation.time}</time>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </aside>
  )
}
