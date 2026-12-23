'use client'

import { useState, type ComponentProps } from 'react'
import { BodyForm } from '@/app/dashboard/BodyForm'
import { GoalsForm } from '@/components/GoalsForm'
import { Modal } from '@/components/ui/Modal'
import { buttonStyles } from '@/components/ui/styles'
import { missingForCalories } from '@/lib/body'

/**
 * The goals in a sheet. While details the daily calories need are missing, it asks for those first, so the goal is
 * worked out from them and only has to be set once. Mount it with a new `key` on every open, to start fresh.
 */
export function GoalsSheet({
  open,
  onClose,
  healthConsent,
  ...goals
}: {
  open: boolean
  onClose: () => void
  healthConsent: boolean
} & Omit<ComponentProps<typeof GoalsForm>, 'onSaved' | 'onAddDetails'>) {
  const [detailsFirst] = useState(() => missingForCalories(goals.body).length > 0)
  const [step, setStep] = useState<'details' | 'goals'>(detailsFirst ? 'details' : 'goals')
  const onDetails = step === 'details'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={onDetails ? 'Your details' : 'Your goals'}
      eyebrow={detailsFirst && `Step ${onDetails ? 1 : 2} of 2`}
    >
      {onDetails && (
        <BodyForm
          body={goals.body}
          goalWeight={goals.goalWeight}
          goalDate={goals.goalDate}
          today={goals.today}
          weightPlan={goals.weightPlan}
          planPace={goals.planPace}
          unit={goals.unit}
          healthConsent={healthConsent}
          submitLabel="Save and set your goal"
          onSaved={() => setStep('goals')}
        >
          <button type="button" onClick={() => setStep('goals')} className={`${buttonStyles.secondary} w-full text-sm`}>
            Skip for now
          </button>
        </BodyForm>
      )}
      {/* Stays mounted behind the details, so going back to add them keeps what's been typed. */}
      <div className={onDetails ? 'hidden' : 'contents'}>
        <GoalsForm {...goals} onSaved={onClose} onAddDetails={() => setStep('details')} />
      </div>
    </Modal>
  )
}
