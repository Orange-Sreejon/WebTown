# Startup Menu - Requirements

A retro dialog that greets the player before the game starts: "Do you wish to join?" with **Start**, **Join** and
**Cancel**. Visual references: `game-ui/gameui2-.jpg` (the dialog: a speech bubble on painted parchment, warning
triangle, bold title, bevelled buttons, dotted focus ring, a tail pointing at a character) and `game-ui/gameui-1.jpg`
(a retro monitor with a desktop: dark screen, checkered border, pale bezel, folders and a pointer).

## Audit (before design)

- **Entry:** `App` -> `SessionGate` -> `GameContainer`. The gate restores or creates the session (a guest at once),
  bootstraps the player's world and house, then mounts the game (`children`) only in its `ready` phase. Without a
  backend it mounts the game in its `local` phase (this device only).
- **Worlds:** `openWorld(user, personal, worldId)` in the gate opens a world; with `worldId` null or the player's own,
  their own town. On sign-in the gate opens `rememberedWorld(user.id)`: the town last chosen on this device (their own
  unless they switched).
- **Joining:** invitation codes exist (`create_invite`, `preview_invite`, `join_world`). `normaliseInviteCode` accepts a
  typed code or a pasted link; `joinWorld(backend, code)` validates in the database and joins (idempotent when already
  a member; refuses invalid, revoked, expired and full invitations with `InviteError`). A `?invite=` link already shows
  `InviteScreen` after sign-in.
- **Input:** the Phaser game does not exist until the gate mounts it, so nothing behind a pre-game screen can react to
  keys.
- **References:** `gameui2-.jpg` shows Microsoft's Clippy and the "Microsoft Word" title; neither file has a recorded
  source. The Sketchbook spec already rules out Microsoft names, icons or fonts. The look is recreated in code; the
  JPEGs are references only and are not shipped or committed by this feature.

## Requirements

### R1 When it appears
- R1.1 With `askToStart` set (the app sets it), the menu is shown after sign-in (or, without a backend, at once) and
  before the game is mounted. The Phaser game is not created while the menu is shown.
- R1.2 A `?invite=` link skips the menu and goes to the existing invitation screen, as today.
- R1.3 While the gate is connecting, failed or signed out, its existing screens are shown, not the menu.

### R2 The dialog
- R2.1 Title "WebTown", question "Do you wish to join?", buttons **Start**, **Join**, **Cancel** (in that order), Start
  focused with a dotted focus ring as in the reference.
- R2.2 The reference's look: speech bubble with rounded corners and a tail, parchment fill, dark outline, warning
  triangle, bold title, bevelled buttons with an underlined access letter. No character under the tail (the owner's
  choice; the reference's Clippy is not used). The screen around it follows `gameui-1.jpg`: a retro monitor on black.
- R2.3 Hover, focus and pressed states on buttons (bevel inverted when pressed); no gradients, shadows or animations
  beyond that.
- R2.4 Fits from 320 px wide phones to desktops without changing its proportions.
- R2.5 Keyboard: Tab moves between buttons, Enter activates the focused one, Escape is Cancel, S and J are Start and
  Join (as the underlined letters say).
- R2.6 Accessible: an `alertdialog` named by its title and described by its question.

### R3 Start
- R3.1 Opens the town the game opens without the menu (`rememberedWorld`: the player's own unless they switched),
  through the gate's existing `openWorld`. Without a backend: the game on this device only.
- R3.2 The player can move at once (the game mounts as it does today).

### R4 Join
- R4.1 Replaces the dialog's content with "Join a World", a code field, **Join** and **Back**.
- R4.2 A code that cannot be an invitation (format) is refused at once with a clear message; nothing is sent.
- R4.3 A well-formed code is joined with the existing `joinWorld`; on success the gate opens that world with
  `openWorld`. Invalid, revoked, expired or full invitations show the existing wording; the field keeps the code.
- R4.4 Back returns to the first dialog. While a join is in progress, buttons are disabled.
- R4.5 Without a backend there are no shared worlds: Join says so and joins nothing (no pretend connection).

### R5 Cancel
- R5.1 Closes the dialog without starting or joining anything; the retro desktop remains, with one WebTown icon.
- R5.2 The icon (double click, or Enter when focused) opens the dialog again.

### R6 Quality
- R6.1 No change to movement, camera, collision, interiors, multiplayer or the database.
- R6.2 Tests for every behaviour above; existing tests keep passing (browser tests press Start where they used to
  arrive in the game directly).
