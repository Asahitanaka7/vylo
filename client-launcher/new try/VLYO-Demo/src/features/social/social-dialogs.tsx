import { useState, type FormEvent } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Button } from '../../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import type { ProfilePrivacySettings, SocialProfile, SocialReportRecord } from '../../types/social'
import { SocialPersonRow } from './social-ui'

export function SocialListDialog({
  description,
  emptyMessage,
  onOpenChange,
  open,
  profiles,
  privacyByAccount,
  title,
}: {
  description: string
  emptyMessage: string
  onOpenChange: (open: boolean) => void
  open: boolean
  profiles: SocialProfile[]
  privacyByAccount: Record<string, ProfilePrivacySettings>
  title: string
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="social-list-description" className="social-dialog">
        <div className="social-dialog-heading">
          <span className="social-dialog-icon"><ShieldAlert size={16} /></span>
          <div>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription id="social-list-description">{description}</DialogDescription>
          </div>
        </div>
        {profiles.length ? (
          <div className="social-people-list">
            {profiles.map((profile) => (
              <SocialPersonRow
                detail="VLYO player"
                key={profile.accountId}
                profile={profile}
                showPresence={privacyByAccount[profile.accountId]?.showOnlineStatus ?? false}
              />
            ))}
          </div>
        ) : (
          <div className="social-dialog-empty">{emptyMessage}</div>
        )}
        <p className="social-demo-footnote">Local demo list · counts and connections are illustrative.</p>
      </DialogContent>
    </Dialog>
  )
}

export function SocialRemoveFriendDialog({
  onOpenChange,
  onRemove,
  open,
  profile,
}: {
  onOpenChange: (open: boolean) => void
  onRemove: () => void
  open: boolean
  profile: SocialProfile
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="social-remove-friend-description" className="social-dialog">
        <div className="social-dialog-heading">
          <span className="social-dialog-icon social-dialog-icon-warning"><ShieldAlert size={16} /></span>
          <div>
            <DialogTitle>Remove @{profile.username}?</DialogTitle>
            <DialogDescription id="social-remove-friend-description">They will be removed from your local demo friends list. No notification is sent.</DialogDescription>
          </div>
        </div>
        <div className="social-dialog-actions">
          <Button onClick={() => onOpenChange(false)} variant="outline">Keep friend</Button>
          <Button
            onClick={() => {
              onRemove()
              onOpenChange(false)
            }}
            variant="primary"
          >
            Remove friend
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function SocialReportDialog({
  onOpenChange,
  onReport,
  open,
  profile,
}: {
  onOpenChange: (open: boolean) => void
  onReport: (category: SocialReportRecord['category']) => void
  open: boolean
  profile: SocialProfile
}) {
  const [category, setCategory] = useState<SocialReportRecord['category']>('other')
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      onReport(category)
      setError('')
      onOpenChange(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo report could not be saved.')
    }
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="social-report-description" className="social-dialog">
        <div className="social-dialog-heading">
          <span className="social-dialog-icon social-dialog-icon-warning"><ShieldAlert size={16} /></span>
          <div>
            <DialogTitle>Report @{profile.username}</DialogTitle>
            <DialogDescription id="social-report-description">Choose a reason for this local demonstration report.</DialogDescription>
          </div>
        </div>
        <form className="social-dialog-form" onSubmit={submit}>
          <label className="social-field">
            <span>Reason</span>
            <select onChange={(event) => setCategory(event.target.value as SocialReportRecord['category'])} value={category}>
              <option value="spam">Spam or misleading content</option>
              <option value="impersonation">Impersonation</option>
              <option value="harassment">Harassment or bullying</option>
              <option value="inappropriate">Inappropriate content</option>
              <option value="other">Something else</option>
            </select>
          </label>
          <p className="social-demo-notice">This report is saved only in local demo data. No moderation team is contacted.</p>
          {error && <p className="social-form-error" role="alert">{error}</p>}
          <div className="social-dialog-actions">
            <Button onClick={() => onOpenChange(false)} variant="outline">Cancel</Button>
            <Button type="submit" variant="primary">Submit demo report</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function SocialBlockDialog({
  onBlock,
  onOpenChange,
  open,
  profile,
}: {
  onBlock: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  profile: SocialProfile
}) {
  const [error, setError] = useState('')

  function block() {
    try {
      onBlock()
      setError('')
      onOpenChange(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The demo block could not be saved.')
    }
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="social-block-description" className="social-dialog">
        <div className="social-dialog-heading">
          <span className="social-dialog-icon social-dialog-icon-warning"><ShieldAlert size={16} /></span>
          <div>
            <DialogTitle>Block @{profile.username}?</DialogTitle>
            <DialogDescription id="social-block-description">This local block hides their profile from your player discovery view and removes demo connections.</DialogDescription>
          </div>
        </div>
        {error && <p className="social-form-error" role="alert">{error}</p>}
        <div className="social-dialog-actions">
          <Button onClick={() => onOpenChange(false)} variant="outline">Cancel</Button>
          <Button onClick={block} variant="primary">Block in this demo</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function SocialMessageDialog({
  onOpenChange,
  open,
  profile,
}: {
  onOpenChange: (open: boolean) => void
  open: boolean
  profile: SocialProfile
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent aria-describedby="social-message-description" className="social-dialog">
        <div className="social-dialog-heading">
          <span className="social-dialog-icon"><ShieldAlert size={16} /></span>
          <div>
            <DialogTitle>Message @{profile.username}</DialogTitle>
            <DialogDescription id="social-message-description">Direct messaging is part of the planned VLYO Social service.</DialogDescription>
          </div>
        </div>
        <div className="social-coming-soon-panel">
          <strong>Coming Soon</strong>
          <p>No message is sent or stored in this preview. Messaging and real-time delivery are not connected.</p>
        </div>
        <div className="social-dialog-actions">
          <Button onClick={() => onOpenChange(false)} variant="primary">Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
