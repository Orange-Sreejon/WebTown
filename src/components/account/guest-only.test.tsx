import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AuthUser } from '../../cloud/auth'
import type { Profile } from '../../cloud/player'
import { AccountPanel, GUEST_ONLY, type AccountActions } from './AccountPanel'
import { StartScreen } from './StartScreen'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

/**
 * A guest-only build (`VITE_EMAIL_ACCOUNTS=off`, no email delivery configured) must not offer anything that needs an
 * email: no adding an email, no log-in, no sign-up, no "Save your progress" promise.
 */
const GUEST: AuthUser = { id: '00000000-0000-4000-8000-000000000001', isAnonymous: true, email: null, pendingEmail: null }
const PROFILE = { id: GUEST.id, displayName: 'Resident 0001', avatar: 'villager', settings: {}, createdAt: '' } as unknown as Profile
const never = (): Promise<never> => new Promise(() => undefined)
const ACTIONS: AccountActions = {
  linkEmail: never, refresh: never, setPassword: never, signIn: never, signOut: never, updateProfile: never,
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

const buttons = (): string[] => [...container.querySelectorAll('button')].map(b => b.textContent ?? '')

describe('a guest-only build', () => {
  it('shows a guest no way to add an email or log in, and says why', () => {
    act(() => root.render(<AccountPanel user={GUEST} profile={PROFILE} actions={ACTIONS} onClose={() => undefined} emailAccounts={false} />))
    expect(container.textContent).toContain(GUEST_ONLY)
    expect(container.querySelector('input[type="email"]')).toBeNull()
    expect(container.textContent).not.toMatch(/Add your email/)
    expect(buttons()).not.toContain('I already have an account')
  })

  it('still offers both to a guest when email accounts are on', () => {
    act(() => root.render(<AccountPanel user={GUEST} profile={PROFILE} actions={ACTIONS} onClose={() => undefined} />))
    expect(container.querySelector('input[type="email"]')).not.toBeNull()
    expect(buttons()).toContain('I already have an account')
  })

  it('offers only Play as guest on the start screen', () => {
    act(() => root.render(<StartScreen notice={null} onGuest={never} onLogin={never} onSignUp={never} emailAccounts={false} />))
    expect(buttons()).toEqual(['Play as guest'])
    expect(container.textContent).not.toMatch(/email/i)
  })
})
