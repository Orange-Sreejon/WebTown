import {
  EVENT_EMOTE, EVENT_MOVE, isScene, parseEmote, parseMove, parsePresence,
  type Facing, type MoveMessage, type PresenceMeta, type SceneId,
} from './protocol'
import { addSample, easeDelay, poseAt, renderDelay, type Sample } from './interpolation'
import { Cooldown, TokenBucket } from './rate-limit'
import type { ChannelStatus, RealtimeChannel, RealtimeTransport } from './transport'
import type { EmoteName, GameEvent, LocalState, MultiplayerLink, RemoteView } from '../lib/multiplayer-link'

/**
 * One player's connection to their world's channel (design 3): connection state, who else is here (presence,
 * checked against the member list), and publishing where the local player is. Pure logic over a
 * `RealtimeTransport`; the game reads it through `MultiplayerLink`, the HUD through `subscribe`.
 */

export interface Member {
  userId: string
  displayName: string
  avatar: string
}

/** `removed`: the member list says this player is no longer in the world; the channel has been left. */
export type SessionStatus = 'connecting' | 'joined' | 'reconnecting' | 'lost' | 'failed' | 'removed' | 'stopped'

export type SessionEvent =
  | { kind: 'status'; status: SessionStatus }
  | { kind: 'joined'; userId: string; name: string }
  | { kind: 'left'; userId: string; name: string }
  | { kind: 'roster' }

export interface RosterEntry {
  userId: string
  name: string
  scene: SceneId
}

export interface WorldSessionOptions {
  transport: RealtimeTransport
  worldId: string
  userId: string
  /** This game's session id (a fresh UUID per mount). */
  sessionId: string
  /**
   * The member list (database, RLS). Names and looks come only from here. Resolves to null when the database says
   * this player is not a member (any more); rejects on any other failure (offline...), which changes nothing.
   */
  loadMembers: () => Promise<Member[] | null>
  selfAvatar: string
  now?: () => number
  /** Reconnecting for longer than this is "connection lost". */
  lostAfterMs?: number
}

/**
 * Presence says who is here and in which scene; positions travel as moves. Supabase Realtime closes the channel of a
 * client that sends more than 5 presence updates (track or untrack) in any 30 s, on every plan
 * (https://supabase.com/docs/guides/realtime/limits), so presence is published on joining and on scene changes
 * only, and never more than this many times per window (one under the limit). Extra changes wait for a free slot.
 */
export const PRESENCE_LIMIT = 4
export const PRESENCE_WINDOW_MS = 30_000
/** After someone new appears, this player's position is sent once, this long later (joins arriving together share it). */
export const HELLO_DELAY_MS = 250
/** A standing jump is sent this long after RESYNC_MS has passed since the previous move (network jitter). */
export const JUMP_MARGIN_MS = 300
/** Someone missing from presence for this long has left (a reconnect briefly empties presence). */
export const LEAVE_GRACE_MS = 1500
/** Unknown users in presence refresh the member list at most this often. */
export const MEMBER_REFRESH_MS = 5000
/**
 * While joined, the member list is reloaded this often, so a removed member disappears for everyone (and learns it
 * themselves), and new names and looks show, without waiting for a reconnect.
 */
export const MEMBER_POLL_MS = 30_000
/**
 * Movement is sent at most this often while walking (5 a second). Supabase's free plan allows 100 messages a second for
 * the whole project, counting each delivery, so a town's traffic is about 5 x walkers x players; others are drawn
 * further in the past to stay smooth (renderDelay).
 */
export const MOVE_INTERVAL_MS = 200
/** The local walk speed (`PLAYER_SPEED`, px/s); a move implying more than 3 times this is refused. */
export const WALK_SPEED_PX_S = 80
const MAX_SPEED_PX_MS = (3 * WALK_SPEED_PX_S) / 1000
/** After this long without an accepted move, any position is accepted again (as a jump). */
export const RESYNC_MS = 2000
/** Incoming messages per sender: on average, and at once. */
export const SENDER_RATE = 20
export const SENDER_BURST = 30
/** A move from a session not (yet) in presence waits this long for its presence. */
const PENDING_MS = 2000
/** How close (feet to feet, px) two players must be to wave; the receiver allows some latency on top. */
export const GREET_RANGE_PX = 48
export const GREET_SLACK_PX = 32
/** One emote a second from this player; others' emotes at most every half second each. */
export const EMOTE_COOLDOWN_MS = 1000
const REMOTE_EMOTE_GAP_MS = 500

/** Presence positions are used only when moves have stopped arriving for this long (they are fresher). */
const PRESENCE_STALE_MS = RESYNC_MS

interface Remote {
  userId: string
  sessionId: string
  name: string
  avatar: string
  scene: SceneId
  x: number
  y: number
  facing: Facing
  walking: boolean
  /** The next frame should jump straight to the position. */
  snap: boolean
  /** Received positions, for interpolation. */
  samples: Sample[]
  /** The last accepted move's sequence number (-1: none from this session yet). */
  lastSeq: number
  /** When the last move was accepted (ms, this clock). */
  lastMoveAt: number
  /** The sender's clock of the last accepted move. */
  lastT: number
  /** Sender clock to this clock: the smallest (receive time - sender time) seen, i.e. the least delayed message. */
  offset: number
  /** How often their moves come while walking (ms, smoothed), which sets how far behind they are drawn. */
  interval: number
  /** How far behind they are drawn right now (eased towards enderDelay(interval)), and when last drawn. */
  delay: number
  drawnAt: number
  bucket: TokenBucket
  lastEmoteSeq: number
  emoteGap: Cooldown
}

export const fallbackName = (name: string | undefined): string => (name && name.trim() ? name.trim() : 'Player')

export class WorldSession implements MultiplayerLink {
  readonly selfAvatar: string
  private readonly o: Required<Omit<WorldSessionOptions, 'selfAvatar'>>
  private channel: RealtimeChannel | null = null
  private _status: SessionStatus = 'connecting'
  private readonly listeners = new Set<(e: SessionEvent) => void>()
  private readonly gameListeners = new Set<(e: GameEvent) => void>()
  private members = new Map<string, Member>()
  private membersLoadedAt = -Infinity
  private membersLoading: Promise<boolean> | null = null
  private readonly remotesByUser = new Map<string, Remote>()
  /** Users missing from presence, and since when. */
  private readonly missingSince = new Map<string, number>()
  private lastPresence: ReadonlyMap<string, readonly unknown[]> = new Map()
  private synced = false
  private local: LocalState | null = null
  private tracked: PresenceMeta | null = null
  /** When presence was published, within the last PRESENCE_WINDOW_MS (oldest first). Kept across rejoins. */
  private readonly trackTimes: number[] = []
  private trackTimer: ReturnType<typeof setTimeout> | null = null
  private helloTimer: ReturnType<typeof setTimeout> | null = null
  private jumpTimer: ReturnType<typeof setTimeout> | null = null
  private lostTimer: ReturnType<typeof setTimeout> | null = null
  private leaveTimer: ReturnType<typeof setTimeout> | null = null
  private pollTimer: ReturnType<typeof setInterval> | null = null
  /** Users seen in presence who were not in the last member list loaded: no reload just for them. */
  private readonly nonMembers = new Set<string>()
  private readonly startedAt: number
  private seq = 0
  private lastMoveSentAt = -Infinity
  private lastSent: LocalState | null = null
  /** Moves from sessions whose presence has not arrived yet: the latest per session. */
  private readonly pending = new Map<string, { msg: MoveMessage; at: number }>()
  /** Incoming messages refused (malformed, stale, too fast, over the rate). For tests and debugging. */
  dropped = 0
  private readonly emoteCooldown = new Cooldown(EMOTE_COOLDOWN_MS)

  constructor(options: WorldSessionOptions) {
    this.o = {
      now: () => Date.now(),
      lostAfterMs: 60_000,
      ...options,
    }
    this.selfAvatar = options.selfAvatar
    this.startedAt = this.o.now()
  }

  get status(): SessionStatus {
    return this._status
  }

  get topic(): string {
    return `world:${this.o.worldId}`
  }

  subscribe(listener: (e: SessionEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  onEvent(listener: (e: GameEvent) => void): () => void {
    this.gameListeners.add(listener)
    return () => this.gameListeners.delete(listener)
  }

  /** Who else is in the world right now (one entry per player). */
  roster(): RosterEntry[] {
    return [...this.remotesByUser.values()].map(r => ({ userId: r.userId, name: r.name, scene: r.scene }))
  }

  /** Loads the member list, then joins the channel. */
  async start(): Promise<void> {
    await this.refreshMembers(true)
    if (this._status === 'stopped' || this._status === 'removed') return
    this.open()
  }

  /**
   * Someone joined, left or was removed from the world (this player changed it, e.g. in the town window): reload the
   * member list now rather than at the next poll.
   */
  membersChanged(): void {
    if (this._status === 'stopped' || this._status === 'removed') return
    void this.refreshMembers(true).then(loaded => { if (loaded) this.applyPresence() })
  }

  /** Leaves the channel and starts over (the Retry button). */
  retry(): void {
    if (this._status === 'stopped' || this._status === 'removed') return
    this.channel?.leave()
    this.channel = null
    this.setStatus('connecting')
    this.open()
  }

  stop(): void {
    if (this._status === 'stopped') return
    this.channel?.leave()
    this.channel = null
    this.clearTimers()
    this.remotesByUser.clear()
    this.setStatus('stopped')
    this.listeners.clear()
    this.gameListeners.clear()
  }

  // ── Publishing ─────────────────────────────────────────────────────────────────────────────────────────

  publish(state: LocalState, now: number): void {
    if (!isScene(state.scene)) return
    const previous = this.local
    this.local = state
    const sceneChanged = previous !== null && previous.scene !== state.scene
    // Presence only when it changes: the first time, and on a scene change. Walking and stopping are moves.
    if (this.tracked === null || sceneChanged) this.requestTrack(now)

    // Movement: 5 a second at most while walking, one when stopping, one on every scene change (presence may wait
    // for its budget, so the move is what tells the others at once), nothing standing.
    const sent = this.lastSent
    const sceneMove = sceneChanged || (sent !== null && sent.scene !== state.scene)
    const stopMove = sent !== null && sent.walking && !state.walking
    const changed = sent === null || sent.x !== state.x || sent.y !== state.y || sent.facing !== state.facing
    const due = now - this.lastMoveSentAt >= MOVE_INTERVAL_MS
    if (sceneMove || stopMove || (state.walking && changed && due)) {
      this.sendMove(state, now)
      return
    }
    // Moved without walking (placed somewhere by the game, e.g. inside the door after a furniture save): one move,
    // since presence no longer follows the position. Receivers refuse a jump within RESYNC_MS of the previous move
    // (too fast), so it waits until it will be taken as a jump.
    const reported = sent ?? this.tracked
    const jumped = !state.walking && reported !== null && Math.hypot(reported.x - state.x, reported.y - state.y) > 0.5
    if (jumped) this.sendJump(now)
  }

  /** Sends the standing position once receivers will accept it as a jump (now, or after the resync time). */
  private sendJump(now: number): void {
    if (this.jumpTimer) return
    const ready = this.lastMoveSentAt + RESYNC_MS + JUMP_MARGIN_MS
    if (now >= ready) {
      if (this.local) this.sendMove(this.local, now)
      return
    }
    this.jumpTimer = setTimeout(() => {
      this.jumpTimer = null
      const s = this.local
      const sent = this.lastSent ?? this.tracked
      if (s && !s.walking && sent && Math.hypot(sent.x - s.x, sent.y - s.y) > 0.5) this.sendMove(s, this.o.now())
    }, ready - now)
  }

  private sendMove(state: LocalState, now: number): void {
    if (!this.channel || this._status !== 'joined' || !isScene(state.scene)) return
    const msg: MoveMessage = {
      v: 1, s: this.o.sessionId, q: ++this.seq, t: Math.max(0, Math.round(now - this.startedAt)), sc: state.scene,
      x: Math.round(state.x * 10) / 10, y: Math.round(state.y * 10) / 10, f: state.facing, w: state.walking ? 1 : 0,
    }
    this.channel.send(EVENT_MOVE, { ...msg })
    this.lastMoveSentAt = now
    this.lastSent = { ...state }
  }

  private presenceMeta(): PresenceMeta | null {
    const s = this.local
    if (!s || !isScene(s.scene)) return null
    return {
      v: 1, s: this.o.sessionId, u: this.o.userId, j: this.startedAt, q: this.seq, sc: s.scene,
      x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10, f: s.facing,
    }
  }

  /** Publishes presence now if the budget allows, otherwise once a slot is free (with the state of that moment). */
  private requestTrack(now: number): void {
    if (this.trackTimer) return
    const wait = this.trackWait(now)
    if (wait <= 0) {
      this.trackNow(now)
      return
    }
    this.trackTimer = setTimeout(() => {
      this.trackTimer = null
      this.requestTrack(this.o.now())
    }, wait)
  }

  /** How long until presence may be published again (0: now). */
  private trackWait(now: number): number {
    while (this.trackTimes.length > 0 && now - this.trackTimes[0]! >= PRESENCE_WINDOW_MS) this.trackTimes.shift()
    return this.trackTimes.length < PRESENCE_LIMIT ? 0 : this.trackTimes[0]! + PRESENCE_WINDOW_MS - now
  }

  private trackNow(now: number): void {
    const meta = this.presenceMeta()
    // Not joined: nothing is sent, and the join publishes it.
    if (!meta || !this.channel || this._status !== 'joined') return
    this.tracked = meta
    this.trackTimes.push(now)
    this.channel.track({ ...meta })
  }

  /**
   * Someone new is here: send this player's position once, so they see where this player is now (presence only
   * holds where this player was when it was last published).
   */
  private scheduleHello(): void {
    if (this.helloTimer) return
    this.helloTimer = setTimeout(() => {
      this.helloTimer = null
      if (this.local) this.sendMove(this.local, this.o.now())
    }, HELLO_DELAY_MS)
  }

  // ── Reading ────────────────────────────────────────────────────────────────────────────────────────────

  remotes(scene: string, now: number): readonly RemoteView[] {
    const out: RemoteView[] = []
    for (const r of this.remotesByUser.values()) {
      if (r.scene !== scene) continue
      if (r.drawnAt > -Infinity) r.delay = easeDelay(r.delay, renderDelay(r.interval), now - r.drawnAt)
      r.drawnAt = now
      const pose = poseAt(r.samples, now, r.delay)
      out.push({
        id: r.userId, name: r.name, avatar: r.avatar, snap: r.snap,
        x: pose?.x ?? r.x, y: pose?.y ?? r.y, facing: pose?.f ?? r.facing, walking: pose?.walking ?? false,
      })
      r.snap = false
    }
    return out
  }

  nearestInRange(scene: string, at: { x: number; y: number }, now: number): { id: string; name: string } | null {
    let best: { id: string; name: string } | null = null
    let bestDistance = Infinity
    for (const view of this.remotesNoSnap(scene, now)) {
      const d = Math.hypot(view.x - at.x, view.y - at.y)
      if (d <= GREET_RANGE_PX && d < bestDistance) {
        bestDistance = d
        best = { id: view.id, name: view.name }
      }
    }
    return best
  }

  wave(): void {
    const me = this.local
    if (!me) return
    const target = this.nearestInRange(me.scene, me, this.o.now())
    if (!target) {
      this.emitGame({ kind: 'notice', text: 'No one is close enough to wave to.' })
      return
    }
    this.emote('wave', target.id)
  }

  emote(emote: EmoteName, to?: string): void {
    const me = this.local
    const now = this.o.now()
    if (!me || !isScene(me.scene)) return
    let targetSession: string | undefined
    if (to !== undefined) {
      const target = this.remotesByUser.get(to)
      const pose = target && target.scene === me.scene ? this.remotesNoSnap(me.scene, now).find(v => v.id === to) : undefined
      if (!target || !pose || Math.hypot(pose.x - me.x, pose.y - me.y) > GREET_RANGE_PX) {
        this.emitGame({ kind: 'notice', text: target ? `${target.name} is too far away to wave to.` : 'They are not here any more.' })
        return
      }
      targetSession = target.sessionId
    }
    if (!this.emoteCooldown.take(now)) return
    if (this.channel && this._status === 'joined') {
      this.channel.send(EVENT_EMOTE, { v: 1, s: this.o.sessionId, q: ++this.seq, e: emote, ...(targetSession ? { to: targetSession } : {}) })
    }
    this.emitGame({ kind: 'emote', from: this.o.userId, emote, self: true })
  }

  /** The interpolated views of `scene` without consuming their snap flags. */
  private remotesNoSnap(scene: string, now: number): RemoteView[] {
    const out: RemoteView[] = []
    for (const r of this.remotesByUser.values()) {
      if (r.scene !== scene) continue
      const pose = poseAt(r.samples, now, r.delay)
      out.push({ id: r.userId, name: r.name, avatar: r.avatar, snap: false, x: pose?.x ?? r.x, y: pose?.y ?? r.y, facing: pose?.f ?? r.facing, walking: false })
    }
    return out
  }

  // ── Channel ────────────────────────────────────────────────────────────────────────────────────────────

  private open(): void {
    const channel = this.o.transport.open(this.topic, this.o.sessionId, [EVENT_MOVE, EVENT_EMOTE], {
      onStatus: (status, detail) => { if (this.channel === channel) this.onChannelStatus(status, detail) },
      onPresence: state => { if (this.channel === channel) this.onPresence(state) },
      onBroadcast: (event, payload) => { if (this.channel === channel) this.onBroadcast(event, payload) },
    })
    this.channel = channel
  }

  private clearTimers(): void {
    for (const t of [this.trackTimer, this.lostTimer, this.leaveTimer, this.helloTimer, this.jumpTimer]) if (t) clearTimeout(t)
    if (this.pollTimer) clearInterval(this.pollTimer)
    this.trackTimer = this.lostTimer = this.leaveTimer = this.helloTimer = this.jumpTimer = this.pollTimer = null
  }

  /** The database says this player is not in the world (any more): leave, show nobody, and say so. */
  private becomeRemoved(): void {
    if (this._status === 'stopped' || this._status === 'removed') return
    this.channel?.leave()
    this.channel = null
    this.clearTimers()
    this.remotesByUser.clear()
    this.missingSince.clear()
    this.pending.clear()
    this.emit({ kind: 'roster' })
    this.setStatus('removed')
  }

  private onChannelStatus(status: ChannelStatus, detail?: { fatal?: boolean }): void {
    if (status === 'joined') {
      if (this.lostTimer) clearTimeout(this.lostTimer)
      this.lostTimer = null
      this.setStatus('joined')
      this.pollTimer ??= setInterval(() => this.membersChanged(), MEMBER_POLL_MS)
      // Presence does not survive a rejoin: publish it again (within the budget). It holds the current position, so
      // whoever is here sees this player at the right place.
      this.tracked = null
      this.requestTrack(this.o.now())
      return
    }
    if (detail?.fatal) {
      this.channel?.leave()
      this.channel = null
      this.remotesByUser.clear()
      this.emit({ kind: 'roster' })
      this.setStatus('failed')
      return
    }
    if (this._status === 'lost' || this._status === 'failed') return
    this.setStatus('reconnecting')
    if (!this.lostTimer) {
      this.lostTimer = setTimeout(() => {
        this.lostTimer = null
        if (this._status !== 'reconnecting') return
        this.remotesByUser.clear()
        this.emit({ kind: 'roster' })
        this.setStatus('lost')
      }, this.o.lostAfterMs)
    }
  }

  private onPresence(state: ReadonlyMap<string, readonly unknown[]>): void {
    this.lastPresence = state
    this.applyPresence()
  }

  /** Rebuilds the roster from the last presence state: one entry per member, the newest session of each. */
  private applyPresence(): void {
    const now = this.o.now()
    const newest = new Map<string, PresenceMeta>()
    let unknown = false
    for (const [key, metas] of this.lastPresence) {
      const meta = parsePresence(metas[metas.length - 1])
      if (!meta || meta.s !== key || meta.u === this.o.userId) continue
      if (!this.members.has(meta.u)) {
        // Not a member as of the last list: shown nobody, and reloaded for only if never checked (or at the poll).
        if (!this.nonMembers.has(meta.u)) unknown = true
        continue
      }
      const seen = newest.get(meta.u)
      if (!seen || meta.j > seen.j) newest.set(meta.u, meta)
    }
    if (unknown) void this.refreshMembers(false).then(loaded => { if (loaded) this.applyPresence() })

    let changed = false
    for (const [userId, meta] of newest) {
      this.missingSince.delete(userId)
      const member = this.members.get(userId)!
      const known = this.remotesByUser.get(userId)
      const sample: Sample = { t: now, x: meta.x, y: meta.y, f: meta.f, w: false }
      if (!known) {
        const r: Remote = {
          userId, sessionId: meta.s, name: fallbackName(member.displayName), avatar: member.avatar,
          scene: meta.sc, x: meta.x, y: meta.y, facing: meta.f, walking: false, snap: true,
          samples: [sample], lastSeq: -1, lastMoveAt: -Infinity, lastT: -1, offset: Infinity, interval: MOVE_INTERVAL_MS,
          delay: renderDelay(MOVE_INTERVAL_MS), drawnAt: -Infinity,
          bucket: new TokenBucket(SENDER_RATE, SENDER_BURST, now),
          lastEmoteSeq: -1, emoteGap: new Cooldown(REMOTE_EMOTE_GAP_MS),
        }
        this.remotesByUser.set(userId, r)
        changed = true
        if (this.synced) this.emit({ kind: 'joined', userId, name: fallbackName(member.displayName) })
        this.takePending(r, now)
        this.scheduleHello()
      } else if (known.sessionId !== meta.s) {
        // A newer session of this player (another tab, or a reload): start over from its presence, and pick up a
        // name or look they may have changed meanwhile.
        void this.refreshMembers(false).then(loaded => { if (loaded) this.applyPresence() })
        Object.assign(known, {
          sessionId: meta.s, scene: meta.sc, x: meta.x, y: meta.y, facing: meta.f, walking: false, snap: true,
          samples: [sample], lastSeq: -1, lastMoveAt: -Infinity, lastT: -1, offset: Infinity, interval: MOVE_INTERVAL_MS, delay: renderDelay(MOVE_INTERVAL_MS), drawnAt: -Infinity, lastEmoteSeq: -1,
        })
        changed = true
        this.takePending(known, now)
        this.scheduleHello()
      } else if (known.scene !== meta.sc && meta.q >= known.lastSeq) {
        // Presence can lag behind moves (it is published within a budget); a move already reported anything newer.
        Object.assign(known, { scene: meta.sc, x: meta.x, y: meta.y, facing: meta.f, walking: false, snap: true, samples: [sample] })
        changed = true
      } else if (meta.q >= known.lastSeq && now - known.lastMoveAt > PRESENCE_STALE_MS) {
        // Published after the last move received (moves were lost, or they are standing): the freshest news.
        if (addSample(known.samples, sample)) known.snap = true
        Object.assign(known, { x: meta.x, y: meta.y, facing: meta.f })
      }
    }
    for (const userId of this.remotesByUser.keys()) {
      if (!newest.has(userId) && !this.missingSince.has(userId)) this.missingSince.set(userId, now)
    }
    this.synced = true
    this.sweepLeavers(now)
    if (changed) this.emit({ kind: 'roster' })
  }

  // ── Movement in ────────────────────────────────────────────────────────────────────────────────────────

  private onBroadcast(event: string, payload: unknown): void {
    if (event !== EVENT_MOVE) return this.onOtherBroadcast(event, payload)
    const msg = parseMove(payload)
    if (!msg) {
      this.dropped++
      return
    }
    const now = this.o.now()
    const remote = this.remoteBySession(msg.s)
    if (!remote) {
      if (msg.s === this.o.sessionId) return
      // Presence usually arrives first; if not, keep the newest move for a moment.
      this.pending.set(msg.s, { msg, at: now })
      if (this.pending.size > 16) this.pending.delete(this.pending.keys().next().value!)
      return
    }
    this.applyMove(remote, msg, now)
  }

  /**
   * An emote: shown above the sender for everyone in their scene. A wave aimed at this player must come from
   * someone close by (their last reported position, with latency slack), or it is ignored.
   */
  private onOtherBroadcast(event: string, payload: unknown): void {
    if (event !== EVENT_EMOTE) return
    const msg = parseEmote(payload)
    const now = this.o.now()
    const r = msg ? this.remoteBySession(msg.s) : undefined
    if (!msg || !r || !r.bucket.take(now) || msg.q <= r.lastEmoteSeq || !r.emoteGap.take(now)) {
      this.dropped++
      return
    }
    const me = this.local
    if (msg.e === 'wave' && msg.to === this.o.sessionId) {
      const close = me !== null && me.scene === r.scene && Math.hypot(r.x - me.x, r.y - me.y) <= GREET_RANGE_PX + GREET_SLACK_PX
      if (!close) {
        // Refused: it does not move the sender's sequence on.
        this.dropped++
        return
      }
      r.lastEmoteSeq = msg.q
      this.emitGame({ kind: 'emote', from: r.userId, emote: msg.e })
      this.emitGame({ kind: 'notice', text: `${r.name} waved at you` })
      return
    }
    r.lastEmoteSeq = msg.q
    this.emitGame({ kind: 'emote', from: r.userId, emote: msg.e })
  }

  protected remoteBySession(sessionId: string): Remote | undefined {
    for (const r of this.remotesByUser.values()) if (r.sessionId === sessionId) return r
    return undefined
  }

  private takePending(remote: Remote, now: number): void {
    const p = this.pending.get(remote.sessionId)
    if (!p) return
    this.pending.delete(remote.sessionId)
    if (now - p.at <= PENDING_MS) this.applyMove(remote, p.msg, now)
  }

  /** Checks one move (rate, order, speed) and adds it to the player's samples. */
  private applyMove(r: Remote, msg: MoveMessage, now: number): void {
    if (!r.bucket.take(now)) {
      this.dropped++
      return
    }
    if (msg.q <= r.lastSeq || msg.t < r.lastT) {
      this.dropped++
      return
    }
    if (r.scene === msg.sc && r.lastMoveAt > -Infinity) {
      const since = now - r.lastMoveAt
      if (since < RESYNC_MS) {
        // Time between the two moves as the sender took them, but no more than they could have been apart.
        const elapsed = Math.min(msg.t - r.lastT, since + 1000)
        const allowed = MAX_SPEED_PX_MS * Math.max(elapsed, MOVE_INTERVAL_MS) + 16
        if (Math.hypot(msg.x - r.x, msg.y - r.y) > allowed) {
          this.dropped++
          return
        }
      }
    }
    if (r.lastT >= 0 && r.walking && msg.sc === r.scene) {
      // Up at once (a slower sender must not be outrun), down slowly.
      const gap = Math.min(msg.t - r.lastT, 1000)
      r.interval = Math.max(0.8 * r.interval + 0.2 * gap, gap)
    }
    r.lastSeq = msg.q
    r.lastMoveAt = now
    r.lastT = msg.t
    const offset = Math.min(r.offset, now - msg.t)
    if (Number.isFinite(r.offset) && offset < r.offset) {
      // A less delayed message: move the timeline earlier with it, so the samples stay in order.
      for (const s of r.samples) s.t -= r.offset - offset
    }
    r.offset = offset
    const sample: Sample = { t: msg.t + r.offset, x: msg.x, y: msg.y, f: msg.f, w: msg.w === 1 }
    const last = r.samples[r.samples.length - 1]
    if (r.scene === msg.sc && last && sample.t - last.t > 2 * MOVE_INTERVAL_MS) {
      // They were standing: start walking from there one interval before this move, at walking pace.
      r.samples.push({ ...last, t: sample.t - MOVE_INTERVAL_MS })
    }
    if (r.scene !== msg.sc) {
      r.scene = msg.sc
      r.samples = [sample]
      r.snap = true
      this.emit({ kind: 'roster' })
    } else if (addSample(r.samples, sample)) {
      r.snap = true
    }
    Object.assign(r, { x: msg.x, y: msg.y, facing: msg.f, walking: msg.w === 1 })
  }

  /** Removes players who have been missing from presence for the grace period. */
  private sweepLeavers(now: number): void {
    let changed = false
    for (const [userId, since] of this.missingSince) {
      if (now - since < LEAVE_GRACE_MS) continue
      this.missingSince.delete(userId)
      const gone = this.remotesByUser.get(userId)
      if (!gone) continue
      this.remotesByUser.delete(userId)
      changed = true
      this.emit({ kind: 'left', userId, name: gone.name })
    }
    if (changed) this.emit({ kind: 'roster' })
    if (this.missingSince.size > 0 && !this.leaveTimer && this._status !== 'stopped') {
      this.leaveTimer = setTimeout(() => {
        this.leaveTimer = null
        this.sweepLeavers(this.o.now())
      }, LEAVE_GRACE_MS)
    }
  }

  /** Reloads the member list, waiting out the rate limit if needed (one load at a time). True when loaded. */
  private async refreshMembers(force: boolean): Promise<boolean> {
    if (this.membersLoading) return this.membersLoading
    const wait = force ? 0 : Math.max(0, this.membersLoadedAt + MEMBER_REFRESH_MS - this.o.now())
    this.membersLoading = (wait > 0 ? new Promise<void>(r => setTimeout(r, wait)) : Promise.resolve()).then(() => {
      if (this._status === 'stopped' || this._status === 'removed') return false
      return this.loadMembersNow()
    }).finally(() => { this.membersLoading = null })
    return this.membersLoading
  }

  private async loadMembersNow(): Promise<boolean> {
    this.membersLoadedAt = this.o.now()
    return this.o.loadMembers().then(
      list => {
        if (list === null) {
          this.becomeRemoved()
          return false
        }
        this.members = new Map(list.map(m => [m.userId, m]))
        this.nonMembers.clear()
        for (const metas of this.lastPresence.values()) {
          const u = parsePresence(metas[metas.length - 1])?.u
          if (u && u !== this.o.userId && !this.members.has(u)) this.nonMembers.add(u)
        }
        // Someone removed from the world disappears at once.
        let changed = false
        for (const [userId, r] of this.remotesByUser) {
          const m = this.members.get(userId)
          if (!m) {
            this.remotesByUser.delete(userId)
            changed = true
          } else {
            r.name = fallbackName(m.displayName)
            r.avatar = m.avatar
          }
        }
        if (changed) this.emit({ kind: 'roster' })
        return true
      },
      error => {
        console.warn('[multiplayer] could not load the member list', error)
        return false
      },
    )
  }

  private setStatus(status: SessionStatus): void {
    if (this._status === status) return
    this._status = status
    this.emit({ kind: 'status', status })
  }

  private emit(event: SessionEvent): void {
    for (const l of [...this.listeners]) l(event)
  }

  private emitGame(event: GameEvent): void {
    for (const l of [...this.gameListeners]) l(event)
  }
}
