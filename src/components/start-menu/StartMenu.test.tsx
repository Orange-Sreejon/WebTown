import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StartMenu } from './StartMenu'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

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

const button = (name: string): HTMLButtonElement | undefined =>
  [...container.querySelectorAll('button')].find(b => b.textContent?.trim() === name)
const dialog = (): HTMLElement | null => container.querySelector('[role="alertdialog"], [role="dialog"]')
const title = (): string | null | undefined => container.querySelector('#sm-title')?.textContent
const input = (): HTMLInputElement => container.querySelector('input')!
const press = (key: string, target: Element = document.activeElement ?? document.body): void => {
  act(() => { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
}
/** Types into the code field the way React sees it. */
function type(text: string): void {
  const el = input()
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    setter.call(el, text)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
const flush = async (): Promise<void> => { await act(async () => { for (let i = 0; i < 5; i++) await Promise.resolve() }) }

function mount(onJoin: ((code: string) => Promise<void>) | null = vi.fn(async () => undefined)) {
  const onStart = vi.fn()
  act(() => root.render(<StartMenu onStart={onStart} onJoin={onJoin} />))
  return { onStart, onJoin }
}

describe('the startup menu', () => {
  it('asks "Do you wish to join?" with Start, Join and Cancel, Start focused', () => {
    mount()
    const d = dialog()!
    expect(d.getAttribute('role')).toBe('alertdialog')
    expect(title()).toBe('WebTown')
    expect(d.textContent).toContain('Do you wish to join?')
    expect([...d.querySelectorAll('button')].map(b => b.textContent)).toEqual(['Start', 'Join', 'Cancel'])
    expect(document.activeElement).toBe(button('Start'))
    // Named and described for assistive technology.
    expect(document.getElementById(d.getAttribute('aria-labelledby')!)?.textContent).toBe('WebTown')
    expect(document.getElementById(d.getAttribute('aria-describedby')!)?.textContent).toBe('Do you wish to join?')
  })

  it('starts with Start, or the S key', () => {
    const { onStart } = mount()
    act(() => button('Start')!.click())
    expect(onStart).toHaveBeenCalledTimes(1)
    press('s')
    expect(onStart).toHaveBeenCalledTimes(2)
  })

  it('opens the code entry with Join (or J), and Back returns to the question', () => {
    mount()
    act(() => button('Join')!.click())
    expect(title()).toBe('Join a World')
    expect(document.activeElement).toBe(input())
    expect(button('Join')).toBeDefined()
    act(() => button('Back')!.click())
    expect(title()).toBe('WebTown')
    expect(dialog()!.textContent).toContain('Do you wish to join?')
    press('j')
    expect(title()).toBe('Join a World')
    press('Escape', input())
    expect(title()).toBe('WebTown')
  })

  it('refuses something that cannot be a code at once, sends nothing, and keeps what was typed', async () => {
    const { onJoin } = mount()
    act(() => button('Join')!.click())
    type('hello')
    act(() => button('Join')!.click())
    await flush()
    expect(container.querySelector('[role="alert"]')!.textContent).toMatch(/doesn't look like an invitation code/)
    expect(onJoin).not.toHaveBeenCalled()
    expect(input().value).toBe('hello')
    expect(input().getAttribute('aria-invalid')).toBe('true')
  })

  it('joins a well-formed code, normalised, from a typed code or a pasted link', async () => {
    const onJoin = vi.fn(async () => undefined)
    mount(onJoin)
    act(() => button('Join')!.click())
    type('  abcd efgh jkmn ')
    act(() => button('Join')!.click())
    await flush()
    expect(onJoin).toHaveBeenLastCalledWith('ABCD-EFGH-JKMN')
    type('https://webtown.example/?invite=PQRS-TUVW-XYZ2')
    act(() => { container.querySelector('form')!.requestSubmit() })
    await flush()
    expect(onJoin).toHaveBeenLastCalledWith('PQRS-TUVW-XYZ2')
  })

  it('shows why a join was refused, keeps the code, and can try again', async () => {
    let fail = true
    const onJoin = vi.fn(async () => { if (fail) throw new Error("This invitation doesn't work. Ask the town owner for a new one.") })
    mount(onJoin)
    act(() => button('Join')!.click())
    type('ABCD-EFGH-JKMN')
    act(() => button('Join')!.click())
    await flush()
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("This invitation doesn't work. Ask the town owner for a new one.")
    expect(input().value).toBe('ABCD-EFGH-JKMN')
    expect(button('Join')!.disabled).toBe(false)
    fail = false
    act(() => button('Join')!.click())
    await flush()
    expect(onJoin).toHaveBeenCalledTimes(2)
    expect(container.querySelector('[role="alert"]')).toBeNull()
  })

  it('holds the buttons while a join is in progress', async () => {
    let finish: () => void = () => undefined
    mount(() => new Promise<void>(resolve => { finish = resolve }))
    act(() => button('Join')!.click())
    type('ABCD-EFGH-JKMN')
    act(() => button('Join')!.click())
    await flush()
    expect(button('Join')!.disabled).toBe(true)
    expect(button('Back')!.disabled).toBe(true)
    expect(container.textContent).toContain('Joining...')
    finish()
    await flush()
  })

  it('without shared worlds, Join says so and joins nothing (no pretend connection)', async () => {
    mount(null)
    act(() => button('Join')!.click())
    type('ABCD-EFGH-JKMN')
    act(() => button('Join')!.click())
    await flush()
    expect(container.querySelector('[role="alert"]')!.textContent).toMatch(/needs WebTown online/)
    expect(input().value).toBe('ABCD-EFGH-JKMN')
  })

  it('Cancel closes the dialog and starts nothing; the WebTown icon opens it again', () => {
    const { onStart, onJoin } = mount()
    act(() => button('Cancel')!.click())
    expect(dialog()).toBeNull()
    expect(onStart).not.toHaveBeenCalled()
    expect(onJoin).not.toHaveBeenCalled()
    const icon = button('WEBTOWN')!
    expect(document.activeElement).toBe(icon)
    expect(container.textContent).toContain('Double-click WebTown')
    act(() => { icon.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) })
    expect(title()).toBe('WebTown')
    press('Escape')
    expect(dialog()).toBeNull()
    press('Enter', button('WEBTOWN')!)
    expect(title()).toBe('WebTown')
    expect(onStart).not.toHaveBeenCalled()
  })

  it('ignores the access letters with a modifier, and other keys', () => {
    const { onStart } = mount()
    act(() => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })) })
    press('w')
    press('a')
    press('d')
    expect(onStart).not.toHaveBeenCalled()
    expect(title()).toBe('WebTown')
  })
})
