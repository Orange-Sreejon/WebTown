# WebTown Phase 1 — Manual Browser Testing Checklist

Run `npm run dev` and open http://localhost:5173 in Chrome or Firefox.
Append `?debug=1` to the URL to show Arcade physics collision bodies (development builds only; a production build ignores it).

---

## Loading

- [ ] Loading screen appears immediately on page load ("WebTown / Loading…")
- [ ] Loading screen disappears and game canvas appears (< 3 seconds locally)
- [ ] No errors in browser DevTools console during or after load

## Rendering

- [ ] Town is visible — green grass fills the entire background
- [ ] A horizontal dirt road runs across roughly the middle of the map
- [ ] A vertical dirt road runs down roughly one-third from the left
- [ ] Road edges have a lighter pavement tile visible along each side
- [ ] At least two houses are visible (one small, one wider)
- [ ] A church building is visible (similar size to House 2)
- [ ] Multiple trees are scattered around the map
- [ ] A water/lake area is visible in the lower-right quadrant
- [ ] Grass detail tiles are scattered around grass areas
- [ ] Pixel art is crisp — no blurring on tiles or character sprite

## Player Character

- [ ] A character sprite is visible at game start
- [ ] The character shows the front-facing standing frame when stationary
- [ ] The character is 2× the base tile size (appears as ~64×96 screen pixels)

## Movement — WASD

- [ ] W key moves the character upward on screen
- [ ] S key moves the character downward
- [ ] A key moves the character left
- [ ] D key moves the character right
- [ ] W + D held together moves diagonally up-right
- [ ] S + A held together moves diagonally down-left
- [ ] Releasing all keys stops the character immediately

## Movement — Arrow Keys

- [ ] ↑ arrow key moves the character upward
- [ ] ↓ arrow key moves the character downward
- [ ] ← arrow key moves the character left
- [ ] → arrow key moves the character right
- [ ] One WASD + one arrow key simultaneously produces combined movement

## Animation

- [ ] Walking down shows the down-facing walk cycle
- [ ] Walking up shows the up-facing walk cycle
- [ ] Walking left shows the left-facing walk cycle
- [ ] Walking right shows the right-facing walk cycle
- [ ] Idle after walking down shows front-facing standing frame
- [ ] Animation does not flicker or stutter during normal movement
- [ ] Walk animation loops smoothly

## Frame-Rate Independence (approximate check)

- [ ] Hold right for ~3 seconds, note distance covered
- [ ] The character appears to move at a consistent speed
- [ ] Diagonal movement covers roughly the same distance per second as straight movement

## Camera

- [ ] Camera follows the player as it moves
- [ ] Walking to the left edge: camera stops showing black/void, player can reach the edge
- [ ] Walking to the right edge: same
- [ ] Walking to the top edge: same
- [ ] Walking to the bottom edge: same

## Collision — Buildings

- [ ] Walking into House 1 from any side stops the player at the wall
- [ ] Walking into House 2 from any side stops the player
- [ ] Walking into the Church from any side stops the player
- [ ] The player can slide along the wall of a building (not get stuck in a corner)

## Collision — Trees

- [ ] Walking into a tree stops the player (at the trunk)
- [ ] The player cannot pass through any tree on the map

## Collision — Map Boundary

- [ ] Walking to the left edge: player stops, cannot go further left
- [ ] Walking to the right edge: player stops, cannot go further right
- [ ] Walking to the top edge: player stops, cannot go further up
- [ ] Walking to the bottom edge: player stops, cannot go further down

## Physics Debug Mode (append `?debug=1` to URL; development builds only)

- [ ] Coloured rectangles are visible on houses, trees, and water barrier
- [ ] The player's physics body (small rectangle near feet) is visible
- [ ] The body positions visually match the collision behaviour observed above

## Lifecycle

- [ ] Navigating away (new tab) and returning: no duplicate canvas elements in DOM
- [ ] Refreshing the page: game loads cleanly again, no console errors

---

## Known Limitations (Phase 1)

- Trees are drawn at DEPTH_STRUCTURE — the player walks in front of tree trunks but
  behind the full tree sprite is not yet implemented (canopy layering is a Phase 2 task).
- No NPC movement, dialogue or sound. (The day/night cycle and Halloween night
  mode were added after Phase 1 — see `docs/ASSETS.md` for their dev overrides.)
- Water area is decorative — the player is blocked by an invisible barrier at the water edge.

---

# Phase 2 — Houses & Interiors

Needs the interior art in `public/assets/interior/` (not in version control —
see `docs/ASSETS.md`, Asset Pack 7).

## Entrances

- [ ] Walk up to any of the seven houses: a small `E: Enter` label appears just
      above the doorway, not over the door itself
- [ ] Walk away: the prompt disappears; only one prompt is ever visible
- [ ] The church shows no prompt and pressing E there does nothing
- [ ] At night (`?time=22:00`) the prompt is still readable above the dark overlay

## Entering

- [ ] E fades out and into the room; holding E does not bounce straight back out
- [ ] The player appears one tile in front of the door, facing down, with **no**
      prompt showing yet; walking up to the door shows `E: Exit` above it

## Room framing (check at each size; use DevTools device toolbar or resize the window)

- [ ] About 1280×720 canvas: zoom 3, room (with brick border) about 66% of the
      width, nothing clipped. A shorter browser window (tabs/toolbars) drops to
      zoom 2 rather than clipping
- [ ] About 1920×1080 canvas: zoom 4, room about 58% of the width, nothing clipped
- [ ] Pixels stay sharp (no blur or uneven pixel sizes) at both sizes
- [ ] Resizing the window while inside re-fits the room without a reload
- [ ] Brick border on the left, right and bottom; soft shadow under the skirting
      board and along the inner edges of the floor

## The room

- [ ] Floor, back wall, door, two curtained windows, painting and clock are visible
- [ ] Bed, nightstand with lamp, chest, bookshelf, rug, table with books and a
      sketchbook, chair, three plants, and the large computer desk are visible
- [ ] The computer and sketchbook do nothing when approached (Phase 2 only; since Phase 3 they open apps, see the Phase 3a checklist)
- [ ] Back wall, bed, nightstand, chest, bookshelf, plants, table, chair and the
      computer desk all block the player; the room's edges block the player and
      the player never walks onto the brick border
- [ ] The rug can be walked over
- [ ] Walking behind/in front of the table, chair, bed and plants layers correctly
      (feet decide who is in front); items on the table stay above the table
- [ ] The whole floor can be reached; the corridor from the start point to the
      door is always clear

## Leaving

- [ ] At the door, E fades back to the town
- [ ] The player is at exactly the spot they entered from, facing the same way,
      with the camera where it was, and does not drift after returning
- [ ] Holding a movement key through the transition does not make the player slide
- [ ] Pressing E again immediately does nothing; after a moment it re-enters
- [ ] The town clock did not advance while inside, and runs again outside
- [ ] With `?time=22:00&timeFrozen=1` the clock is still frozen after a visit
- [ ] Pumpkins, lamps, window glow and bats behave as before at night

## Robustness

- [ ] Enter and leave ten times: no slowdown, no duplicate prompts
- [ ] Rename `public/assets/interior/` and press E at a door: the screen flashes
      and the player stays in the town, still playable
- [ ] Enter, leave and enter again while holding a movement key: no stuck input

## Art playground

`/interior-test.html` (dev server only) shows the Milestone 0 art comparison.
It is not part of the production build.

# Furniture Editor MVP

Spec: `.kiro/specs/furniture-editor-mvp/`.

> **Changes are lost after a reload.** Layouts are kept in memory only (the
> in-memory `HouseLayoutStore`). Leaving and re-entering a house keeps your
> saved layout for the session; reloading the page resets every house to the
> default room. There is no localStorage, account or backend yet.

Your house is `house-a` (`src/game/config/ownership.ts`). In `npm run dev`,
`?owner=house-c` makes another house yours for testing; production builds
ignore it.

## Ownership

- [ ] In house A an **Edit House** button shows at the top right; walking still works
- [ ] In any other house there is no button and nothing can be edited
- [ ] The button disappears while leaving through the door

## Edit mode

- [ ] Edit House opens a panel on the right; the player stands still and E does not open the door
- [ ] A faint grid covers the room; the doorway and the spot inside it are shaded blue ("keep clear")
- [ ] At 1280×720 the panel does not cover the room; "Changes are kept only until you reload the page" is visible without scrolling
- [ ] "Hide" collapses the panel to Save / Cancel / status; "Show" brings it back

## Select and drag

- [ ] Clicking furniture outlines it in yellow and names it in the panel; bare floor clears it
- [ ] Clicking the sketchbook on the table selects the sketchbook, not the table; the door cannot be selected
- [ ] A click without moving only selects; dragging moves a preview that snaps to the 16px grid
- [ ] A free spot shows green with "This spot is free"; dropping moves the item there
- [ ] Over the bed it shows red with "Overlaps the bed"; dropping puts it back where it was
- [ ] In the doorway: "Blocks the way to the door"; on the spot inside the door: "Blocks the spot inside the door"
- [ ] Dragged outside the room: "Doesn't fit on the floor here"; a picture dragged onto the floor: "Must hang on the back wall"
- [ ] Esc during a drag cancels it
- [ ] Dragging the table carries the sketchbook and the books with it
- [ ] The sketchbook dragged over the floor is red ("Must rest on a table or nightstand"); over the nightstand it is green and lands there

## Add and remove

- [ ] Choosing Stool in the catalogue marks it pressed; a ghost follows the pointer, green or red; clicking a green spot places and selects it
- [ ] Esc, or choosing Stool again, stops placing
- [ ] Adding two stools names them `stool` and `stool-2`
- [ ] The catalogue never offers the computer or the sketchbook
- [ ] Remove (or the Delete key) removes the selected chest
- [ ] With the computer or sketchbook selected, Remove is disabled and says why
- [ ] With the table selected, Remove is disabled ("Move the sketchbook and the books off it first"); after moving both to the nightstand it can be removed

## Save and cancel

- [ ] Save is disabled until something changes
- [ ] Save returns to walking; the new furniture blocks the player and sorts in front/behind correctly
- [ ] If furniture was placed where the player stood, the player appears inside the door after saving
- [ ] Cancel discards every change since Edit House was pressed
- [ ] Leave and re-enter house A: the saved layout is still there; other houses are unchanged
- [ ] Reload the page: house A is back to the default room

## Regression

- [ ] Enter/exit, exact return position, clock pause and Halloween night mode work as before

## Known limitation

At a 1920×1080 window the interior is drawn at 4.5 screen pixels per art
pixel. `Scale.EXPAND` stretches the 1280×720 canvas by 1.5 with CSS, on top of
the interior's ×3 camera zoom, so pixels are slightly uneven at that size. This
predates the editor (see the Phase 2 camera work) and is tracked separately.

# WebTown Phase 3a — Personal Spaces Manual Checklist

Phase 3a is a **local demonstration**: website and drawings are saved in this
browser's IndexedDB only. Other devices and browsers cannot see them.
Client-side owner / visitor restrictions can be bypassed with developer tools.

Sections are added task by task (see `.kiro/specs/personal-spaces-mvp/tasks.md`).
The full checklist is completed in task P3-17.

## Interaction and freeze (P3-02)

Automated in Vitest: object targets, open/close session, key gate, and Phaser's real keyboard
manager (W A S D E arrows Space reach a text field while an app is open).

Manual, in the browser (1280x720), owner house `house-a` and a visitor house `house-b`:

- [ ] Stand at the computer: prompt `E: Use Computer`. At the sketchbook: `E: Open Sketchbook`.
- [ ] E opens a placeholder window over the game; the room stays visible behind it.
- [ ] The title shows Computer or Sketchbook; house and mode are right (owner in `house-a`,
      visitor in `house-b`; `?owner=house-b` swaps them in dev).
- [ ] Hold a movement key while pressing E: the player does not move while open.
- [ ] In the "Typing test" field type `wasd e` and use the arrow keys: all arrive.
- [ ] E, or E held down, while open does not leave the house or open anything else.
- [ ] Esc, the Close button and clicking Close twice quickly all close it once.
- [ ] After closing: same position and facing, prompt back, WASD and arrows move the player,
      the player does not walk by itself, E at the door still exits.
- [ ] The Edit House button is hidden while an app is open and back after.
- [ ] In furniture edit mode E opens nothing; Save and Cancel still work.
- [ ] Open and close 20 times: nothing changes; walk out, back in, and repeat once.
- [ ] Move the table in the furniture editor: the Sketchbook prompt follows it.
## Website: HTML/CSS Site Studio (`.kiro/specs/website-studio/`)

Automated in Vitest: the project rules (names, limits, image signatures), the markup check, templates and the
migration of every old field with hostile strings, the page builder (every removal and rewrite), storage v2 (upgrade
keeps v1 data, one transaction per save, conflicts, damaged records, house isolation, fault injection), the host
message guards, `SiteFrame`, the Studio (pages, images, save, conflict, layouts, leaving), CodeMirror in jsdom, and
the import boundaries (visitor code cannot reach the Studio, writers, storage or CodeMirror).

Automated in real browsers: `npm run test:e2e` (Playwright: Chromium, Firefox and WebKit; starts the Vite dev server
on port 5180 and a beacon on 8766). It opens the website window with the same app-bridge message Phaser sends and
checks: an owner builds a grid-based zine from Blank with an uploaded animated GIF, a second page and a phone-width
media query; Save; reload; a visitor sees the same page and can follow links; external links ask first; another
house is untouched; a hostile page (scripts, handlers, refresh, base, forms, frames, `@import`, fonts, `ping`,
prefetch) sends nothing to the beacon and cannot reach WebTown; a visitor never downloads the Studio or CodeMirror.
Playwright's WebKit is not branded Safari; Safari and mobile browsers are untested.

`tests/e2e/code-editor.spec.mjs` enters a house and opens the computer by the real route (door, E, computer, E),
then uses the real keyboard in the editor: Tab and Shift+Tab on a line and on selected lines, Enter keeping the
indentation, HTML tag and attribute suggestions accepted with Enter, `</` closing the open tag, CSS property and value
suggestions with arrow keys, brackets and quotes closing themselves, bracket matching, Format and its undo, warnings
in the gutter, and dark mode (Studio and editor colours, remembered after a reload, the website's computed styles
and markup unchanged).

Manual, in a headed browser, owner `house-a`, visitor `house-b` (or `?owner=house-b`):

- [ ] At the computer, E opens "WebTown Browser". With nothing saved: "Nothing here yet" and, for the owner,
      Blank website and Classic personal homepage. A visitor sees only "Nothing here yet".
- [ ] Blank opens the Site Studio: name, status ("Not saved yet"), Save, Split / Code / Preview, Desktop / Phone,
      Refresh, Auto, Start over, Exit; Pages, `style.css` and Images on the left; HTML editor and preview.
- [ ] The editor highlights HTML and CSS, shows line numbers and indents new lines; Tab indents; Escape then Tab
      leaves the editor; Ctrl+Z / Ctrl+Y undo and redo; Ctrl+F searches; Ctrl+S saves.
- [ ] Typing `<di` or `backg` lists suggestions; arrows and Enter pick one; `</` closes the open tag. Format (or
      Shift+Alt+F) fixes indentation and trailing spaces, and one Ctrl+Z undoes it. An unclosed tag shows a warning
      in the gutter. Dark mode darkens the whole Studio and the editor, is remembered after a reload, and the preview
      looks the same in both.
- [ ] Typing updates the preview about half a second later; with Auto off, only Refresh does.
- [ ] New page (type `about`: it becomes `about.html`), Rename, Set as homepage (star), Delete (asks; the last page
      cannot be deleted). Unsaved pages have a dot.
- [ ] Upload a PNG, a JPEG, an animated GIF, a WebP and an SVG (button and drag and drop): each shows as
      `assets/<name>`; Copy path, Insert (`<img>` in HTML, `url()` in CSS); Delete warns where it is still used.
      A text file renamed `.png`, a file over 5 MB and an unknown type are refused with a reason.
- [ ] A link in the preview to another page switches the Studio to it; `#section` links scroll within the page.
- [ ] Save, Exit, reload the tab, open the computer again: the website is the same. As a visitor it is the same page.
- [ ] An external `https://` link asks "Open it in a new tab?" in WebTown's own bar; Open uses a new tab; Cancel does
      nothing. `javascript:` and `http://` links do nothing.
- [ ] Two tabs: save in one, then in the other: "Saved somewhere else" offers Keep editing, Load the other version
      and Save mine anyway.
- [ ] Close, Escape (outside the editor) or Exit with unsaved changes asks "Leave without saving?"; closing the
      browser tab asks too.
- [ ] Start over offers Blank or Classic and keeps the images.
- [ ] A house with an old (form-based) website shows it converted, with a note; Open Site Studio and Save keep it;
      the old `sites` record in DevTools > IndexedDB is unchanged.
- [ ] Damage the `siteProjects` record in DevTools: the owner is told it can't be read and is offered a fresh start;
      the visitor sees "This website can't be shown right now"; nothing is deleted until the owner saves.
- [ ] In a private window with storage blocked: "Not saved: changes will be lost when you close this tab."
- [ ] Check at 1280x720, 1920x1080 and 390x844: the window fits; the Studio stacks its panels when narrow.
- [ ] After closing, the player is where they were and WASD, E and the door work.
## Sketchbook: WebTown Paint (`.kiro/specs/sketchbook-paint/`)

Automated in Vitest: every drawing operation pixel by pixel (strokes without gaps, brush discs, clipping, rectangles
and ellipses in all fill styles, an ellipse outline that Fill cannot leak through, flood fill on 1280 x 1024,
airbrush, text masks), Shift snapping, pointer-to-pixel at several zooms, history limits, the paint session for every
tool (preview, cancel, undo / redo, resize), artwork storage (contract on memory and IndexedDB, 50-drawing limit,
house isolation, damaged records, full disk), the guard and visitor access, the Paint window with a test codec
(tools, options, palette, menus by mouse and keyboard, dialogs, autosave, close and save failure, New / Open / Rename /
Delete, export, Escape), the visitor's viewer and the import boundary.

Automated in real browsers (`npm run test:e2e`, Chromium, Firefox and WebKit), with the real game: enter house-a, stand
at the notebook, see `E: Open Sketchbook`, press E; held movement keys do not move the player and Phaser's keyboard
is off; draw with every tool and check pixels; colours, sizes, undo / redo, clear, 200% and a small window; Export
PNG; close (player in place, can walk); reopen; reload; as another house's owner the drawing is view only, that
house starts blank, and house-a's drawing is unchanged.

Manual, in a headed browser (1280x720, 1920x1080, 390x844):

- [ ] At the notebook, E opens "Untitled - WebTown Paint" over the room: blue title bar, File Edit View Image Colors
      Help, the toolbox on the left with its options box, the colour box and the status bar.
- [ ] Each tool draws as its tooltip says; the pressed tool is obvious; the status bar shows the pointer position and
      the size; right-click on a swatch sets the background colour and right-drag draws with it.
- [ ] Fast scribbles have no gaps; a stroke that leaves the canvas and comes back continues; nothing is drawn outside.
- [ ] Shift makes straight lines, squares and circles; Fill fills exactly the enclosed area.
- [ ] Text: click, type several lines, click outside to place it; Escape cancels the box only.
- [ ] Image > Attributes: 320 x 200 transparent shows the checkerboard; Eraser makes transparency; Undo restores.
- [ ] View > Zoom 200% and 400% keep the pixels crisp and the pointer exact; Zoom to Fit fits a small window.
- [ ] Wait two seconds after drawing: the status bar says "Saved on this device only". Close and reopen, and reload
      the page: the drawing is still there.
- [ ] File > New keeps the old drawing (File > Open shows both); Rename changes the title bar; Delete asks first.
- [ ] Export PNG downloads the picture at its real size; a transparent canvas stays transparent in the file.
- [ ] Escape mid-stroke cancels the stroke; Escape otherwise closes (after saving); menus close with Escape alone.
- [ ] As a visitor (`?owner=house-b` in house-a), the Sketchbook is view only: Previous / Next, Export, nothing to edit.
- [ ] With storage blocked (private window), the status bar says the drawing is kept until the tab closes.
- [ ] After closing, the player is where they were and WASD, E and the door work.
## Persistence and limits (P3-05, P3-11, P3-14)

Automated (Vitest, fake-indexeddb): drawings per house with the 50 limit, website projects and images saved in one transaction, reload persistence,
independence between houses, damaged records and images, full disk, blocked upgrade, closed connection, revision
conflicts, owner guard, visitor access without a writer, and the version 1 to 2 upgrade keeping old data.

Manual, in a real browser:

- [ ] Save a website, reload the page: it is still there, and the window says "Saved on this device only".
- [ ] Open the same page in a different browser or device: your website is not there (3a is local).
- [ ] A website name of `<script>alert(1)</script>` shows as text in WebTown's window.
## Regression

# Phase 4 - Accounts and persistence (`.kiro/specs/phase4-accounts/`, setup in `docs/ACCOUNTS.md`)

Automated in Vitest:
- The migrations on real PostgreSQL (PGlite with a shim of Supabase's `auth` and `storage`), with two permanent
  users, guests, a player of another world, a resident of a shared world and the `anon` role: RLS on every table, no
  client writes to worlds, memberships or house assignment, profile columns, every function (idempotent bootstrap,
  compare-and-swap, validation, the 50-drawing limit, asset and drawing paths, import receipts), Storage policies
  and cascades on account deletion. Two policies were weakened on purpose to check the tests catch it.
- The cloud repositories against that database: furniture, website (pages, CSS, images in Storage) and drawings
  persist across sessions; stale saves from another tab are refused; another player's house is refused; network
  failures keep the work; damaged stored data is reported, not shown.
- The one-time copy of this device's work: copied once, never duplicated (also after a failure or a forgotten
  marker), the account's website wins, a second account on the device gets nothing, the drawing limit is reported.
- The session (guest at once, same guest after reload, upgrade keeps the id, existing email not merged, log out and
  in, confirmations, network failures) and the session gate and account panel in jsdom.

Automated against a real Supabase test project: `npm run test:live` (see `docs/ACCOUNTS.md`).

Manual, with a configured project (1280x720 and 390x844):

- [ ] First visit: the game starts with no form; "Guest · Save your progress" at the bottom left.
- [ ] Reload: the same guest (Supabase's `sb-...-auth-token` in local storage keeps the same user id), same house.
- [ ] In house-a: Edit House works and the arrangement is back after a reload; other houses have no Edit House.
- [ ] A website and a drawing made in house-a are back after a reload and after closing the tab.
- [ ] Two tabs: save the same furniture or website in both; the second is refused with "changed somewhere else".
- [ ] Guest panel: one plain sentence about losing a guest account; typing W A S D in its fields does not move the player.
- [ ] Add an email: "Confirm your email" until the link is opened; then "Choose a password"; afterwards the control shows
      the name, and everything made as a guest is still there.
- [ ] An email that already has an account: told it is not merged; logging in to it needs the box ticked, and the guest's
      work is not in that account.
- [ ] Log out: the start screen (no new guest is made); Log in brings the same town back, on another browser too.
- [ ] Device with Phase 3a data (a website and drawings saved before accounts): after the first start with an account they
      are in the account, a note says so, and a reload does not copy them again.
- [ ] Offline at start: "Couldn't reach WebTown" with Try again and Play on this device only; offline while editing: the
      save fails with a message and the work stays in the editor.
- [ ] Without `VITE_SUPABASE_*`: everything works as in Phase 3a and nothing mentions accounts.

# Phase 5 - Multiplayer (`.kiro/specs/multiplayer/`, setup and limits in `docs/MULTIPLAYER.md`)

Automated in Vitest:
- The schema on PGlite with several users, strangers and `anon`. It covers:
  - invitations: the code is shown once and only its hash is stored, owner only, 1 to 30 days, 20 open at most;
  - preview, join (idempotent, first free house, the 8th player refused), and invalid, revoked and expired codes;
  - leaving and removing (the house is emptied), and strangers refused everything;
  - the `realtime.messages` policies, for members only, by topic, closed after leaving.
- The protocol: malformed, oversized, out-of-bounds and wrongly typed messages are dropped.
- Interpolation: smooth at 5 Hz with jittery arrival, a slow uneven sender drawn without stepping back, the
  render delay changed without turning the clock back, jumps not tweened.
- World sessions over an in-memory realtime hub. It covers:
  - presence: names from the member list only, one character per player (newest tab), leaves after a grace,
    flicker-free reconnects, refusal, "connection lost" and Retry, worlds kept apart;
  - movement: at most 5 a second, none while standing, smooth, stops where they stopped; stale, reordered,
    too fast and spammed moves dropped; delayed bunches, scene changes, reconnects, no leaks between worlds;
  - waving and emotes: range checked by sender and receiver, cooldowns, spam.
- The town window and the invitation screen through the real session gate on the real database: invite, join from
  the link, play in that town with house B, remembered after a reload, go home, revoke, leave, be removed.

Automated with two real players: `npm run test:multiplayer`. Chromium and Firefox run as two separate guests, on
the production app and supabase-js, against the local Supabase stand-in (`tests/multiplayer/emulator.mjs`: the
real migrations and policies on PGlite). It is not Supabase; see `npm run test:live`. It checks:
- invitation, presence with names, the six looks, a dropped connection and reconnect, leaving;
- walking with the real keyboard: drawn every frame always forward and never jumping; the send rate measured at the
  server; the position right after a reconnect; into a house and back; a third guest in another world sees and is
  seen by nobody;
- Q waves (notice, bubbles), the button waves back, out of range it is refused, a forged wave from afar is
  relayed by the server but ignored, emotes;
- a made-up code, a stranger opening the town by id (database refuses) or the channel directly (policy refuses),
  leaving from the town window.

Manual, with two browsers (or a normal and a private window) on a configured project:

- [ ] Player A: "Town: My WebTown" > Create invitation > Copy link. Player B opens the link: "Join My WebTown?",
      who invited them, "1 of 7 players". Join: B is in A's town; both status lines say "Online · 2 players".
- [ ] Each sees the other's character and name; walking looks smooth both ways; names stay readable at night.
- [ ] B goes into house B: A no longer sees B in the town. A goes in too: B is there and moves.
- [ ] Next to each other: "Q: Wave to <name>". Q waves; the other sees "<name> waved at you". Far apart, Q says
      "No one is close enough to wave to."
- [ ] Turn B's network off for 10 s: B shows "Reconnecting...", A sees B leave; network on: B is back, once.
- [ ] Close B's tab: A sees "<name> left". Reopen: B is back in A's town.
- [ ] A revokes the invitation: the link now says "This invitation doesn't work". A removes B: B's next start
      opens B's own town with a note.
- [ ] The furniture editor, the website and the Sketchbook still work in both towns; the emote bar steps aside
      while they are open.

# Sound (`.kiro/specs/audio/design.md`)

Automated: `src/audio/*.test.ts` and `src/components/audio/audio-ui.test.tsx` (every sound short, quiet, clean at
both ends and repeatable; surfaces distinct; loops seamless; the engine silent until a gesture, one AudioContext,
gaps and voice caps, no repeated variant, volumes without restarts, mute, hidden tab, day/night crossfade, indoor
muffling; saved settings; computer, keys, Sketchbook and pencil only when they should). `tests/e2e/audio.spec.mjs`
in a real browser: one AudioContext after the first click, footsteps in step with the walk (about one every 333 ms)
on the right surface and stopping when the player stops, sound actually coming out, crickets at night, the door once
in and once out, wooden floors inside, the computer and the Sketchbook once per opening and closing, mute and saved
settings after a reload. Playwright's WebKit build for Windows has no Web Audio: there the test checks the game runs
silently with no errors.

Manual, with headphones at a normal listening level (nobody automated has listened):

- [ ] Before any click: silence. After the first click: soft wind; by day, an occasional distant bird.
- [ ] Walking: soft steps in time with the legs, a rustle on grass, a duller tap on the road; silence the moment you
      stop. Never a continuous loop, never two steps at once.
- [ ] Press 3 (dev build) for night: the birds stop and crickets come up slowly; press 1: morning again.
- [ ] Enter a house: one gentle creak; inside, knock-like steps on the wooden floor and the town muffled through the
      walls; leave: one soft thud. Nothing plays if a house fails to load.
- [ ] Computer: a faint fan and two-note chime on opening; nothing while idle; a soft click per key typed in the
      editor; a short falling tone on closing.
- [ ] Sketchbook: a page turn on opening; a soft pencil only while drawing; a closing book on Close.
- [ ] The speaker button (bottom right): Mute silences everything at once; the sliders change the level smoothly
      without restarting anything; reload: the same settings.
- [ ] Switch to another tab: silence; come back: the ambience carries on.
- [ ] Two players: each hears only their own steps and doors.
- [ ] Nothing is ever louder than conversation level, and nothing gets tiring after ten minutes.

# Community Hall (`.kiro/specs/community-hall/`, overview in `docs/COMMUNITY-HALL.md`)

Automated in Vitest:
- The database on PGlite, with the owner, a moderator, a member, a stranger, a member of another town and `anon`:
  - the Hall made for every town and never a second one;
  - moderators (only the owner appoints) and the append-only log;
  - the `hall:<uuid>` channel rules;
  - drawings: limits, hide, restore, clear, lock, viewport and catch-up reads, and changes in order;
  - the website draft: compare-and-swap on save, revisions kept, publish and rollback, the draft lock, and the
    `community-assets` bucket policies.

  The files are `canvas-schema.test.ts`, `community-website-schema.test.ts` and the Hall part of
  `multiplayer-schema.test.ts`. Policies were weakened on purpose to check that these tests catch it.
- The canvas engine: geometry, chunks, the store's consistency rule, previews, the session (one read at a time,
  throttled announcements, retries and rollback when refused).
- The windows, on the real database: the Community Canvas (tools, locks, Clear area), the Community Website (draft,
  versions, publishing, locked draft) and the moderation panel (log in words, Bring back, locks, moderators).
- The Hall in the game (`community-hall.test.ts`): the church door, the room, the kiosk and easel targets, closed
  without an account.

Automated with two real players on the Supabase stand-in (`npm run test:multiplayer`, Chromium owner and Firefox
resident):
- `hall.spec.mjs`: entering through the church door, seeing each other inside and not from outside, the kiosk, no
  furniture editing, leaving at the church door, houses as before.
- `canvas.spec.mjs`: drawing together (preview while drawing, then stored), undo and redo reaching the other player,
  a resident can't erase the owner's drawing, catching up after a dropped connection.
- `community-website.spec.mjs`: a resident writes and saves the draft, the owner sees who is editing and publishes,
  the resident gets the published version without reopening.
- `moderation.spec.mjs`:
  - only the moderator has Moderation and Clear area;
  - the owner removes the resident's drawing and brings it back from the log;
  - locking: the resident is told at once, can't draw, and the moderator still can;
  - unlocking;
  - clearing an area with a note: the right drawings are gone for both, and the log records it all.

Automated in Chromium, Firefox and WebKit (`npm run test:e2e`): `community-hall.spec.mjs`, the Hall stays closed
without an account and houses still open.

Automated against a real Supabase test project (`npm run test:live`): `tests/live/hall.spec.mjs`, two players in the Hall; the other player receives the database's canvas and lock announcements (H5).

Manual, with `npm run dev:local` and two browsers (or a normal and a private window), 1280x720 and 390x844:

- [ ] Player A creates an invitation, player B joins. At the church door both see `E: Enter Community Hall`.
- [ ] Inside, each sees the other move. A player waiting outside sees neither of them.
- [ ] At the notebook table `E: Community Canvas` opens the canvas. At the computer desk `E: Community Website` opens
      the kiosk. Edit House is not offered.
- [ ] B draws: A sees a faint line while B draws, then the finished line. Undo and redo reach A.
- [ ] B can't erase A's drawing. A (the owner) can erase B's, and Moderation > Log shows it with Bring back, which
      returns it for both.
- [ ] A locks the canvas with a note: B's status line says "A moderator has locked the canvas for now." without
      reopening, and B's pen is off. A unlocks: B can draw again.
- [ ] A uses Clear area over B's drawings: the dialog counts them, Clear hides them for both, the log has the note.
- [ ] A makes B a moderator: B now has Moderation and Clear area. A removes B as moderator: they are gone again.
- [ ] B writes the draft in the Site Studio and saves. A opens the draft: "B is editing the draft too." A publishes;
      B, on the Published tab, gets it without reopening. Both see the same page.
- [ ] A locks the draft: B can't save it. A can.
- [ ] Turn B's network off for 10 s while A draws: B catches up when it is back.
- [ ] Without `VITE_SUPABASE_*`: the church door says the Hall opens online, and E does nothing.

# Startup menu (`.kiro/specs/startup-menu/`)

Automated: `src/components/start-menu/StartMenu.test.tsx` (views, keys, code checks, errors, Cancel and reopen),
the menu cases in `SessionGate.test.tsx` (before the game, Start, Cancel, no backend, invitation links skip it),
Join with a real code and an unknown one in `worlds-gate.test.tsx` (real database), and
`tests/e2e/start-menu.spec.mjs` in Chromium, Firefox and WebKit. Other browser tests press Start through
`tests/start-menu.mjs`.

Manual (1280x720 and a phone):

- [ ] Opening WebTown shows the monitor with "Do you wish to join?", Start focused (dotted ring). No game behind it.
- [ ] Hover, focus (Tab) and pressed states on the three buttons; S and J work; Escape is Cancel.
- [ ] Start opens your town and you can walk at once.
- [ ] Join: a typo is refused at once; an owner's code (from their town window) opens their town with a house for you;
      a revoked code says "This invitation doesn't work" and keeps what you typed; Back returns.
- [ ] Cancel leaves the desktop with the WebTown icon; double-click (or Enter) opens the dialog again.
- [ ] An invitation link still goes straight to "Join <town>?".

# Production build and CSP (src/build/security-headers.ts, 	ests/prod/)

The production build writes dist/_headers for Cloudflare Pages: the Content-Security-Policy (its connect-src
names the one Supabase project from VITE_SUPABASE_URL, https:// and wss://), HSTS, 
osniff,
Referrer-Policy, X-Frame-Options, COOP and a Permissions-Policy. The two sandbox pages (site-host.html,
site-nav.html) get their own rules.

Automated:
- src/build/security-headers.test.ts: the policy, the origins it accepts and refuses, the file format and its
  line limit.
- 
pm run test:prod: builds 	ests/prod/dist against the local stand-in and serves it with
  scripts/serve-dist.mjs, which applies _headers the way Cloudflare does. In Chromium, Firefox and WebKit it
  fails on any CSP violation while a guest signs in, walks, enters a house, opens the Site Studio and a resident
  page in the sandbox, and draws in the Sketchbook; it also checks that blocked code (eval, inline script, other
  origins) really is blocked.
- WEBTOWN_PROD_LIVE=1 npm run test:prod: the same build against the Supabase test project in .env.live.local
  (	ests/prod/live-csp.spec.mjs), including Storage saves and the Realtime WebSocket.

The local server copies Cloudflare's rules; it is not Cloudflare. After each production deploy, check by hand:
- [ ] curl -I https://<project>.pages.dev/ shows the CSP and the other headers above.
- [ ] The browser console shows no CSP violation while you play as a guest, enter a house, open the computer and the
      Sketchbook, and walk with a second player.
- [ ] /site-host.html has no X-Frame-Options and its CSP is rame-ancestors 'self'; resident pages show.
- [ ] The Turnstile check on sign-in loads (no challenges.cloudflare.com violation).
