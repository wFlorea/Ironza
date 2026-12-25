import { callProblem } from '@/lib/attempt'
import type { AuthState } from './auth-state'

type AuthAction = (previous: AuthState, formData: FormData) => Promise<AuthState>

/** `action` for `useActionState`, with a call that breaks off shown in the form, so it keeps what was typed. */
export function keepingForm(action: AuthAction): AuthAction {
  return (previous, formData) => action(previous, formData).catch((error: unknown) => ({ error: callProblem(error) }))
}
