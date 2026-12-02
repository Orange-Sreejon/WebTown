import { useEffect, useRef, useState } from 'react'
import { normaliseInviteCode } from '../../cloud/worlds'
import './start-menu.css'

export interface StartMenuProps {
  /** Start: the game in the town it opens anyway (the player's own unless they switched). */
  onStart: () => void
  /**
   * Join the world of this invitation code (already normalised). Resolves once the town is opening; rejects with an
   * error whose message is shown. `null` when there are no shared worlds (WebTown on this device only).
   */
  onJoin: ((code: string) => Promise<void>) | null
}

type View = 'ask' | 'join' | 'desktop'

const OFFLINE = 'Joining a world needs WebTown online. This copy runs on this device only, so there are no worlds to join.'
const NOT_A_CODE = "That doesn't look like an invitation code. It has 12 letters and digits, like ABCD-EFGH-JKMN."

/**
 * The startup menu (`.kiro/specs/startup-menu/`): a retro dialog, "Do you wish to join?", shown before the game is
 * mounted. Start and Join hand over to the session gate, which owns worlds and sessions; Cancel only closes the
 * dialog and leaves the retro desktop, where the WebTown icon opens it again. The look recreates the references in
 * `game-ui/` in code: no image from there is used.
 */
export function StartMenu({ onStart, onJoin }: StartMenuProps): React.ReactElement {
  const [view, setView] = useState<View>('ask')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const live = useRef(true)
  const startRef = useRef<HTMLButtonElement>(null)
  const codeRef = useRef<HTMLInputElement>(null)
  const iconRef = useRef<HTMLButtonElement>(null)

  useEffect(() => () => { live.current = false }, [])
  useEffect(() => {
    if (view === 'ask') startRef.current?.focus()
    else if (view === 'join') codeRef.current?.focus()
    else iconRef.current?.focus()
  }, [view])

  const openJoin = (): void => {
    setError(null)
    setView('join')
  }

  const submit = async (event?: React.FormEvent): Promise<void> => {
    event?.preventDefault()
    if (busy) return
    const normalised = normaliseInviteCode(code)
    if (!normalised) {
      setError(NOT_A_CODE)
      return
    }
    if (!onJoin) {
      setError(OFFLINE)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onJoin(normalised)
    } catch (e) {
      if (!live.current) return
      setError(e instanceof Error && e.message ? e.message : "Couldn't join that world. Please try again.")
    } finally {
      if (live.current) setBusy(false)
    }
  }

  const onAskKey = (event: React.KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (key === 'escape') setView('desktop')
    else if (key === 's') onStart()
    else if (key === 'j') openJoin()
    else return
    event.preventDefault()
  }

  const onJoinKey = (event: React.KeyboardEvent): void => {
    if (event.key === 'Escape' && !busy) {
      event.preventDefault()
      setView('ask')
    }
  }

  return (
    <main className="sm-screen">
      <div className="sm-monitor">
        <div className="sm-glass">
          <div className="sm-desk">
            {view === 'desktop' ? (
              <div className="sm-desktop">
                <button type="button" ref={iconRef} className="sm-icon" onDoubleClick={() => setView('ask')}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setView('ask') } }}>
                  <span className="sm-folder" aria-hidden="true" />
                  <span className="sm-icon-label">WEBTOWN</span>
                </button>
                <p className="sm-hint" role="status">Double-click WebTown to open it again.</p>
              </div>
            ) : (
              <div className="sm-scene">
                {view === 'ask' ? (
                  <section className="sm-bubble" role="alertdialog" aria-modal="true" aria-labelledby="sm-title"
                    aria-describedby="sm-question" onKeyDown={onAskKey}>
                    <div className="sm-head">
                      <WarningIcon />
                      <h1 id="sm-title" className="sm-title">WebTown</h1>
                    </div>
                    <p id="sm-question" className="sm-text">Do you wish to join?</p>
                    <div className="sm-buttons">
                      <button type="button" ref={startRef} className="sm-button" onClick={onStart}>
                        <span className="sm-key">S</span>tart
                      </button>
                      <button type="button" className="sm-button" onClick={openJoin}>
                        <span className="sm-key">J</span>oin
                      </button>
                      <button type="button" className="sm-button" onClick={() => setView('desktop')}>Cancel</button>
                    </div>
                  </section>
                ) : (
                  <form className="sm-bubble" role="dialog" aria-modal="true" aria-labelledby="sm-title"
                    aria-describedby="sm-question" onKeyDown={onJoinKey} onSubmit={e => void submit(e)} noValidate>
                    <div className="sm-head">
                      <WarningIcon />
                      <h1 id="sm-title" className="sm-title">Join a World</h1>
                    </div>
                    <p id="sm-question" className="sm-text">Type the invitation code a town's owner gave you, or paste their link.</p>
                    <label className="sm-field">
                      <span>Invitation code</span>
                      <input ref={codeRef} className="sm-input" value={code} disabled={busy} autoComplete="off"
                        spellCheck={false} maxLength={300} aria-invalid={error ? true : undefined}
                        aria-describedby={error ? 'sm-error' : undefined} onChange={e => setCode(e.target.value)} />
                    </label>
                    {error && <p id="sm-error" className="sm-error" role="alert">{error}</p>}
                    {busy && <p className="sm-text" role="status">Joining...</p>}
                    <div className="sm-buttons">
                      <button type="submit" className="sm-button" disabled={busy}>
                        <span className="sm-key">J</span>oin
                      </button>
                      <button type="button" className="sm-button" disabled={busy} onClick={() => setView('ask')}>Back</button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="sm-power" aria-hidden="true" />
      </div>
    </main>
  )
}

/** A warning triangle on a 16 x 16 pixel grid, drawn for WebTown (after the reference's). */
function WarningIcon(): React.ReactElement {
  return (
    <svg className="sm-warning" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="#2a2117" d="M7 1h2v1h1v2h1v2h1v2h1v2h1v2h1v3H1v-3h1v-2h1V8h1V6h1V4h1V2h1z" />
      <path fill="#e8c62e" d="M7 3h2v2h1v2h1v2h1v2h1v2h1v1H2v-1h1v-2h1V9h1V7h1V5h1z" />
      <path fill="#2a2117" d="M7 6h2v4H7zM7 11h2v2H7z" />
    </svg>
  )
}
