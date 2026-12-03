/**
 * Cloudflare Turnstile, for Supabase's CAPTCHA protection on sign-ins. Loaded only when the build has a site key.
 * The widget is "interaction-only": most players never see it; when Cloudflare wants a click, a small box shows at
 * the bottom of the screen. Each token is used once, so a new one is fetched for every sign-in.
 */
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TIMEOUT_MS = 120_000

interface TurnstileOptions {
  sitekey: string
  action: string
  appearance: 'interaction-only'
  callback: (token: string) => void
  'error-callback': () => void
  'expired-callback': () => void
  'timeout-callback': () => void
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined
  remove(widgetId: string): void
}

let loading: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => {
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile
      if (api) resolve(api)
      else reject(new Error('Turnstile did not start.'))
    }
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Turnstile could not be loaded.'))
    }
    document.head.appendChild(script)
  })
  return loading
}

/** A fresh Turnstile token for one sign-in. Rejects if the check fails, expires or takes over two minutes. */
export async function turnstileToken(siteKey: string): Promise<string> {
  const api = await loadTurnstile()
  // Outside React on purpose: Turnstile needs a plain element it owns, and it lives only for this one check.
  const box = document.createElement('div')
  Object.assign(box.style, {
    position: 'fixed', left: '50%', bottom: '16px', transform: 'translateX(-50%)', zIndex: '2147483000',
  })
  document.body.appendChild(box)
  return new Promise<string>((resolve, reject) => {
    let widgetId: string | undefined
    let settled = false
    const finish = (error: Error | null, token?: string): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (widgetId !== undefined) api.remove(widgetId)
      box.remove()
      if (error) reject(error)
      else resolve(token ?? '')
    }
    const timer = setTimeout(() => finish(new Error('The human check took too long.')), TIMEOUT_MS)
    const failed = (): void => finish(new Error('The human check did not succeed.'))
    try {
      widgetId = api.render(box, {
        sitekey: siteKey,
        action: 'sign-in',
        appearance: 'interaction-only',
        callback: token => finish(null, token),
        'error-callback': failed,
        'expired-callback': failed,
        'timeout-callback': failed,
      })
    } catch {
      failed()
    }
  })
}
