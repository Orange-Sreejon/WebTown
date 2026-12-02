import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RECONNECT_BASE_MS, RECONNECT_MAX_MS, supabaseRealtime, type RealtimeClientLike } from './supabase-backend'
import type { ChannelStatus } from '../multiplayer/transport'

/**
 * Stabilization B2: reopening a world's channel while the previous one is still being left. The fake client
 * behaves like realtime-js 2.119 (RealtimeClient.channel, RealtimeChannel._onClose, phoenix Channel.leave): the
 * same channel object is returned for a topic until it has closed, which needs the server's answer to the leave,
 * and a channel that is leaving ignores subscribe().
 */
type Callback = (status: string, error?: Error) => void

class FakeChannel {
  state: 'closed' | 'joined' | 'leaving' = 'closed'
  subscribeCalls = 0
  private callbacks: Callback[] = []
  constructor(readonly topic: string) {}
  on(): this { return this }
  presenceState(): Record<string, unknown[]> { return {} }
  track(): Promise<string> { return Promise.resolve('ok') }
  send(): Promise<string> { return Promise.resolve('ok') }
  subscribe(callback: Callback): this {
    this.subscribeCalls++
    if (this.state !== 'closed') return this // as realtime-js: only a closed channel joins
    this.callbacks.push(callback)
    this.state = 'joined'
    queueMicrotask(() => callback('SUBSCRIBED'))
    return this
  }
  /** The server shuts the channel (phx_close), as Supabase does on ClientPresenceRateLimitReached. */
  serverClose(): void {
    this.state = 'closed'
    for (const cb of this.callbacks) cb('CLOSED')
  }
}

function fakeClient(): RealtimeClientLike & { channels: FakeChannel[]; answerLeave: () => void; created: number } {
  const pending: Array<() => void> = []
  const c = {
    channels: [] as FakeChannel[],
    created: 0,
    channel(topic: string) {
      const existing = c.channels.find(ch => ch.topic === `realtime:${topic}`)
      if (existing) return existing
      const ch = new FakeChannel(`realtime:${topic}`)
      c.created++
      c.channels.push(ch)
      return ch
    },
    getChannels() { return c.channels },
    removeChannel(ch: FakeChannel) {
      ch.state = 'leaving'
      return new Promise<'ok'>(resolve => {
        pending.push(() => {
          c.channels = c.channels.filter(x => x !== ch)
          ch.state = 'closed'
          resolve('ok')
        })
      })
    },
    answerLeave() { for (const p of pending.splice(0)) p() },
  }
  return c as unknown as RealtimeClientLike & { channels: FakeChannel[]; answerLeave: () => void; created: number }
}

const flush = async (): Promise<void> => { for (let i = 0; i < 5; i++) await Promise.resolve() }

function openOn(transport: ReturnType<typeof supabaseRealtime>) {
  const statuses: ChannelStatus[] = []
  const channel = transport.open('world:w', 'key', ['mv'], {
    onStatus: s => statuses.push(s),
    onPresence: () => undefined,
    onBroadcast: () => undefined,
  })
  return { channel, statuses }
}

describe('the Supabase realtime adapter', () => {
  it('joins again when a channel for the same world is reopened before the old one has closed', async () => {
    const client = fakeClient()
    const transport = supabaseRealtime(client)
    const first = openOn(transport)
    await flush()
    expect(first.statuses).toEqual(['joined'])

    first.channel.leave()
    const second = openOn(transport) // at once: the server has not answered the leave yet
    await flush()
    expect(second.statuses).toEqual([]) // waiting, not stuck on the old object
    client.answerLeave()
    await flush()
    expect(second.statuses).toEqual(['joined'])
    expect(client.created).toBe(2)
    expect(first.statuses).toEqual(['joined']) // the old session hears nothing more
  })

  it('does not join at all if the new session is left again while it waits', async () => {
    const client = fakeClient()
    const transport = supabaseRealtime(client)
    const first = openOn(transport)
    await flush()
    first.channel.leave()
    const second = openOn(transport)
    second.channel.leave()
    client.answerLeave()
    await flush()
    expect(second.statuses).toEqual([])
    expect(client.created).toBe(1)
  })

  it('opens at once when nothing is being left', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    expect(a.statuses).toEqual(['joined'])
  })
})

/**
 * A channel the server closes is not rejoined by supabase-js (seen live: ClientPresenceRateLimitReached left the
 * player on "Reconnecting..." for good). The adapter opens a new one itself, with backoff.
 */
describe('the Supabase realtime adapter, after the server closes the channel', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  const current = (client: ReturnType<typeof fakeClient>): FakeChannel => client.channels[client.channels.length - 1]!
  const wait = async (ms: number, client: ReturnType<typeof fakeClient>): Promise<void> => {
    client.answerLeave()
    await vi.advanceTimersByTimeAsync(ms)
    client.answerLeave()
    await flush()
  }

  it('joins again by itself, on a new channel', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    current(client).serverClose()
    expect(a.statuses).toEqual(['joined', 'closed'])
    await wait(RECONNECT_BASE_MS - 1, client)
    expect(a.statuses).toEqual(['joined', 'closed']) // not before the backoff
    await wait(1, client)
    expect(a.statuses).toEqual(['joined', 'closed', 'joined'])
    expect(client.created).toBe(2)
  })

  it('backs off 1 s, 2 s, 4 s while it keeps being closed, and starts over once joined', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    const joinedAfter = async (ms: number): Promise<boolean> => {
      const before = a.statuses.length
      current(client).serverClose()
      await wait(ms - 1, client)
      const early = a.statuses.slice(before).includes('joined')
      await wait(1, client)
      return !early && a.statuses.slice(before).includes('joined')
    }
    // Closed again at once each time it joins: the waits grow.
    expect(await joinedAfter(RECONNECT_BASE_MS)).toBe(true)
    // A join resets the backoff, so each close after a successful join waits the base time again.
    expect(await joinedAfter(RECONNECT_BASE_MS)).toBe(true)
    expect(client.created).toBe(3)
  })

  it('grows the wait while joining keeps failing, up to the maximum', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    // Every new channel is closed before it can join.
    const original = client.channel.bind(client)
    let opened = 0
    ;(client as unknown as { channel: typeof client.channel }).channel = ((topic: string, opts?: unknown) => {
      const ch = original(topic, opts as never) as unknown as FakeChannel
      opened++
      ch.subscribe = (cb: Callback) => { queueMicrotask(() => cb('CLOSED')); return ch }
      return ch as never
    }) as typeof client.channel
    current(client).serverClose()
    const at: number[] = []
    let t = 0
    for (let i = 0; i < 6; i++) {
      const before = opened
      while (opened === before && t < 120_000) {
        await wait(100, client)
        t += 100
      }
      at.push(t)
    }
    const gaps = at.map((v, i) => v - (at[i - 1] ?? 0))
    expect(gaps[0]).toBeGreaterThanOrEqual(1000)
    expect(gaps[1]).toBeGreaterThanOrEqual(2000)
    expect(gaps[2]).toBeGreaterThanOrEqual(4000)
    expect(gaps[3]).toBeGreaterThanOrEqual(8000)
    expect(Math.max(...gaps)).toBeLessThanOrEqual(RECONNECT_MAX_MS + 200)
    expect(a.statuses.filter(s => s === 'joined')).toEqual(['joined'])
  })

  it('does not join again if the session leaves while it waits', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    current(client).serverClose()
    a.channel.leave()
    await wait(RECONNECT_MAX_MS * 2, client)
    expect(a.statuses).toEqual(['joined', 'closed'])
    expect(client.created).toBe(1)
  })

  it('ignores the old channel once a new one has been opened', async () => {
    const client = fakeClient()
    const a = openOn(supabaseRealtime(client))
    await flush()
    const old = current(client)
    old.serverClose()
    await wait(RECONNECT_BASE_MS, client)
    old.serverClose() // a late close of the replaced channel
    await wait(RECONNECT_MAX_MS, client)
    expect(a.statuses).toEqual(['joined', 'closed', 'joined'])
    expect(client.created).toBe(2)
  })
})
