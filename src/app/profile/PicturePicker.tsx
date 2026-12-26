'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { Check, Pencil } from 'lucide-react'
import { Alert } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { ProfilePicture } from '@/components/ui/ProfilePicture'
import { attempt } from '@/lib/attempt'
import { PROFILE_PICTURES } from '@/lib/profile-pictures'
import type { ProfilePicture as Picture } from '@/lib/types'
import { saveProfilePicture } from './actions'

/** The user's profile picture; a tap opens the ready-made ones to pick another. */
export function PicturePicker({ picture }: { picture: Picture }) {
  // A tapped picture shows right away, and goes back to the saved one if that fails.
  const [current, setCurrent] = useOptimistic(picture)
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [, startSaving] = useTransition()

  function pick(next: Picture) {
    if (next.id === current.id) return setOpen(false)
    setError(null)
    startSaving(async () => {
      setCurrent(next)
      const result = await attempt(saveProfilePicture(next.id))
      if (!result.ok) setError(result.error)
      setOpen(!result.ok)
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setOpen(true)
        }}
        aria-label={`Change your profile picture, now ${current.name}`}
        className="press relative rounded-full"
      >
        <ProfilePicture
          picture={current}
          eager
          className="h-28 w-28 shadow-[0_0_40px_-8px_var(--color-primary)] ring-4 ring-primary/25"
        />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-background bg-surface text-primary">
          <Pencil size={14} />
        </span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Profile picture">
        <div className="min-h-0 overflow-y-auto pt-4">
          {error && <Alert className="mb-4">{error}</Alert>}
          <div className="grid grid-cols-4 gap-3 p-1.5">
            {PROFILE_PICTURES.map((option) => {
              const selected = option.id === current.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => pick(option)}
                  aria-label={option.name}
                  aria-pressed={selected}
                  className={`press relative rounded-full ring-offset-2 ring-offset-surface [--press-scale:0.9] ${
                    selected ? 'ring-[3px] ring-primary-solid' : ''
                  }`}
                >
                  <ProfilePicture picture={option} className="h-auto w-full" />
                  {selected && (
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary-solid text-on-primary">
                      <Check size={14} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </Modal>
    </>
  )
}
