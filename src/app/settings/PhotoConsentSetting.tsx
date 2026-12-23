'use client'

import { useState, useTransition } from 'react'
import { Camera } from 'lucide-react'
import { Alert, Card } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { savePhotoConsent } from './actions'

/** Whether meal photos may be sent to the AI service that scans them; saved as soon as it changes. */
export function PhotoConsentSetting({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, startSaving] = useTransition()

  function save(next: boolean) {
    setOn(next)
    setError(null)
    startSaving(async () => {
      const result = await savePhotoConsent(next).catch(() => null)
      if (result?.ok) return
      setOn(!next)
      setError(result?.error ?? 'Could not reach the server. Check your connection and try again.')
    })
  }

  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Camera size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p id="photo-consent-label" className="font-semibold">Scan meal photos</p>
          <p className="text-xs text-muted">
            {on ? 'Photos you scan are sent to Anthropic, an AI company in the US.' : 'Off. No photos are sent anywhere.'}
          </p>
        </div>
        <Switch on={on} onChange={save} disabled={pending} aria-labelledby="photo-consent-label" />
      </div>
      {error && <Alert className="mt-3">{error}</Alert>}
    </Card>
  )
}
