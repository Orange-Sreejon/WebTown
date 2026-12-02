# Startup Menu - Design

## 1. Where it sits

`SessionGate` gains one prop, `askToStart` (default `false`; `App` passes `true`), and two phases:

```
connecting -> (signed in) -> menu --Start--> openWorld(rememberedWorld) -> ready (game mounted)
                               \--Join(code)--> joinWorld(code) -> openWorld(worldId) -> ready
no backend -> local-menu --Start--> local (game mounted)
?invite=  -> invite (InviteScreen, unchanged)
```

The game (`children`) is mounted only in `ready` and `local`, as today, so the menu needs no input blocking and no
Phaser change. The gate keeps owning sessions, worlds and the run token that cancels stale work; the menu only calls
the callbacks it is given.

## 2. Components (`src/components/start-menu/`)

- `StartMenu.tsx`: one component with three views, `ask` (the dialog), `join` (code entry) and `desktop` (after
  Cancel). Props:
  - `onStart(): void`
  - `onJoin: ((code: string) => Promise<void>) | null`: resolves when the gate has taken over; rejects with an error
    whose text is shown. `null`: no shared worlds (no backend).
  - The code is normalised with `normaliseInviteCode` before `onJoin`; a code that can't be one is refused locally.
- `start-menu.css`: the monitor (bezel, checkered border, dark screen) and the bubble (parchment, outline, tail,
  bevelled buttons, dotted focus ring). Sizes scale with one CSS variable, so proportions hold from 320 px up.
- Artwork: the warning triangle is an inline SVG drawn on a pixel grid for this project. No character, and no image
  files; the production asset allowlist is unchanged.
- Error wording for invitations is shared with `InviteScreen` (`describeInviteError`, moved out of it unchanged).

## 3. Keyboard

The game is not mounted, so keys cannot reach it. In the `ask` view: Enter on the focused button, Escape is Cancel,
S and J are Start and Join. In the `join` view the field gets the keys; Enter submits, Escape is Back.

## 4. Tests

- `StartMenu.test.tsx` (jsdom): views, buttons, keys, format refusal, errors shown with the code kept, busy state,
  Cancel and reopen, nothing called on Cancel.
- `SessionGate.test.tsx`: with `askToStart`, the menu comes before the game and the game is not mounted; Start mounts
  it in the player's own house; without a backend, Start plays on this device and Join says it needs a connection.
- `worlds-gate.test.tsx` (real database on PGlite): Join with an owner's code opens that town with a house there; an
  unknown code is refused with the existing wording and the player stays at the menu.
- Browser tests: `tests/start-menu.mjs` presses Start when the menu appears (used by the existing helpers);
  `tests/e2e/start-menu.spec.mjs` checks the real app in Chromium, Firefox and WebKit: menu first, no game behind it,
  keys don't start anything, Start, Join and Back, Cancel and reopen.
