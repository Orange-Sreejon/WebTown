import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionController } from './auth'
import { supabaseAuth, type AuthClientLike } from './supabase-backend'

/**
 * Seen in WebKit on the production build (about 3 visits in 10): a first visit showed "You were signed out (perhaps in
 * another tab)" instead of starting as a guest. supabase-js reports INITIAL_SESSION (no session) when the controller
 * subscribes; the adapter hands events over a tick later, and when the guest sign-in finished first, that stale
 * "no session" was taken for a sign-out. INITIAL_SESSION only says what `restore()` reads itself, so it is not passed
 * on; a real sign-out (SIGNED_OUT, also from another tab) still is.
 */

const GUEST = { id: '00000000-0000-4000-8000-000000000001', is_anonymous: true }
type Listener = (event: string, session: { user: typeof GUEST } | null) => void

function fakeClient() {
  const listeners: Listener[] = []
  const fake = {
    auth: {
      onAuthStateChange(listener: Listener) {
        listeners.push(listener)
        // As supabase-js: the current session (none on a first visit) right away.
        listener('INITIAL_SESSION', null)
        return { data: { subscription: { unsubscribe: () => { listeners.splice(listeners.indexOf(listener), 1) } } } }
      },
      async getSession() { return { data: { session: null }, error: null } },
      async signInAnonymously() {
        const session = { user: GUEST }
        for (const l of listeners) l('SIGNED_IN', session)
        return { data: { user: GUEST, session }, error: null }
      },
    },
    emit(event: string, session: { user: typeof GUEST } | null) { for (const l of listeners) l(event, session) },
  }
  return fake
}

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('the Supabase auth adapter\'s session events', () => {
  it('starts a first visit as a guest even when the sign-in finishes before the initial "no session" event is handed over', async () => {
    const client = fakeClient()
    const controller = new SessionController(supabaseAuth(client as unknown as AuthClientLike), 'https://webtown.example/')
    const state = await controller.start()
    expect(state.status).toBe('signed-in')
    await vi.runAllTimersAsync()
    expect(controller.current.status).toBe('signed-in')
  })

  it('still reports a real sign-out (for example in another tab)', async () => {
    const client = fakeClient()
    const controller = new SessionController(supabaseAuth(client as unknown as AuthClientLike), 'https://webtown.example/')
    await controller.start()
    await vi.runAllTimersAsync()
    client.emit('SIGNED_OUT', null)
    await vi.runAllTimersAsync()
    expect(controller.current).toEqual({ status: 'signed-out', notice: 'You were signed out (perhaps in another tab).' })
  })
})
