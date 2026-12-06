import { useEffect, useState } from 'react'
import { Check, CircleAlert, LoaderCircle, Play, ShieldCheck } from 'lucide-react'
import { Button } from '../../components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../../components/ui/dialog'
import type { Installation } from '../../types/domain'

type PreviewState = 'idle' | 'preparing' | 'complete'

export function LaunchPreviewDialog({
  installation,
  open,
  onOpenChange,
}: {
  installation: Installation
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [state, setState] = useState<PreviewState>('idle')

  useEffect(() => {
    if (!open || state !== 'preparing') return
    const timer = window.setTimeout(() => setState('complete'), 950)
    return () => window.clearTimeout(timer)
  }, [open, state])

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setState('idle')
    onOpenChange(nextOpen)
  }

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent aria-describedby="launch-preview-description" className="launch-dialog">
        <div className="launch-art">
          <img alt="" src="/world-art.svg" />
          <span className="art-shade" />
          <div className="launch-art-copy">
            <span className="eyebrow">LAUNCH PREVIEW</span>
            <strong>{installation.name}</strong>
            <span>{installation.version} <i /> {installation.loader}</span>
          </div>
        </div>
        <div className="launch-dialog-body">
          <div className="launch-dialog-title">
            <div>
              <DialogTitle className="dialog-title">Ready when you are</DialogTitle>
              <DialogDescription className="dialog-description" id="launch-preview-description">
                Review the demo launch state for this profile.
              </DialogDescription>
            </div>
            <span className="status-ready"><span /> PROFILE READY</span>
          </div>

          {state === 'idle' ? (
            <div className="launch-checklist">
              <div><Check size={15} /><span>Profile configuration loaded</span><small>Demo</small></div>
              <div><Check size={15} /><span>Memory allocation</span><small>{installation.memoryGb} GB</small></div>
              <div><CircleAlert size={15} /><span>Minecraft engine connection</span><small>Not connected</small></div>
            </div>
          ) : (
            <div aria-live="polite" className={`launch-result launch-result-${state}`} role="status">
              {state === 'preparing' ? (
                <><LoaderCircle className="spin" size={18} /><div><strong>Preparing preview…</strong><span>Simulating the launcher hand-off</span></div></>
              ) : (
                <><ShieldCheck size={19} /><div><strong>Preview complete</strong><span>No game was launched and no files were changed.</span></div></>
              )}
            </div>
          )}

          <div className="launch-demo-note">
            <span>DEMO</span>
            <p>This standalone interface is not connected to Minecraft, Microsoft sign-in or a game engine.</p>
          </div>
          <div className="dialog-actions">
            <Button onClick={() => onOpenChange(false)} variant="ghost">
              {state === 'complete' ? 'Done' : 'Cancel'}
            </Button>
            {state !== 'complete' && (
              <Button
                disabled={state === 'preparing'}
                onClick={() => setState('preparing')}
                variant="primary"
              >
                {state === 'preparing' ? <LoaderCircle className="spin" size={15} /> : <Play size={15} fill="currentColor" />}
                {state === 'preparing' ? 'Previewing…' : 'Preview launch'}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
