# Community Hall

The Community Hall is the shared building of a WebTown town. Everyone who belongs to the town can go in, draw on one
shared canvas and work on one shared website. The town's owner and the moderators they appoint look after both.

Spec: `.kiro/specs/community-hall/` (requirements, design, tasks). The Noticeboard (CH-09) is a later milestone and is
not built.

## Where it is and who can enter

- The **church** is the Community Hall. Walk to its door: `E: Enter Community Hall`. It is not one of the seven house
  slots, so the town still has seven houses and at most seven players.
- It is one standard room. There is no furniture editing inside.
- Inside there are two things to use:
  - The **computer desk** is the **kiosk**. It opens the Community Website (`E: Community Website`).
  - The **notebook table** is the **easel**. It opens the Community Canvas (`E: Community Canvas`). Dedicated kiosk
    and easel art does not exist yet.
- Players inside the Hall see each other move, as inside a house. Players outside don't see them.
- The Hall needs an account and a configured Supabase project. Without one (this device only), the door says the
  Hall opens when you play online, and E does nothing. The dev-only `?owner=community-hall` is refused.

## Roles

| Role | Who | Can |
|---|---|---|
| Member | Everyone in the town | See the published website and the whole canvas. Edit the shared website draft. Draw, and erase and undo their own drawings |
| Moderator | The town's owner (always), and members the owner appoints | Everything a member can, plus: erase anyone's drawing, bring back a removed drawing, clear an area, lock or unlock the canvas and the draft, publish or roll back the website, read the moderation log |
| Owner | The person who owns the town | Everything a moderator can, plus: appoint and remove moderators |

Every rule is enforced in PostgreSQL, by Row Level Security and database functions. The app only hides buttons a
player can't use. When someone leaves or is removed from the town, they lose every Hall role. Their drawings and
website revisions stay, shown as by "a former member".

## Community Canvas

- **The canvas:** a very large shared drawing (coordinates up to 1,000,000 units in each direction), with pan and
  zoom.
- **Tools:** pen, marker, eraser and move, with a fixed palette and line widths, and undo and redo of your own
  changes.
- **How drawings are shared:**
  - What others draw appears while they draw it, as a faint preview. It becomes permanent when they finish.
  - Only the part near what you are looking at is loaded.
  - After a dropped connection, the canvas catches up on what it missed. Anything you drew while offline is sent
    when the connection is back, or reported as not saved.
- **Erasing hides a drawing rather than deleting it.** A moderator can bring it back from the moderation log.
- **Limits:** 2,000 points per drawing, widths 1 to 64, 60 new drawings a minute per member, and at most 5,000
  drawings per load or per clear. The database enforces them.

## Community Website

- **One shared draft, one published version.** Every member edits the draft in the same Site Studio as their own
  house's website. Visitors to the kiosk see the published version, in the same sandbox as house websites. No script
  in a page ever runs (see `security.md`).
- **Saving and history:**
  - Saving the draft checks that nobody saved in between. If someone did, the Studio offers its usual choices.
  - The kiosk shows who else is editing the draft at the moment. Editing is not live together character by
    character.
  - Every save keeps a revision. The newest 30 are kept, plus the 10 most recently published.
- **Publishing:** a moderator publishes any kept version. The dialog says what changes, and warns when it is a
  rollback to an older version.
- **Images:** uploads go to the Hall's own storage bucket (`community-assets`), at most 5 MB each. The pages and
  images together are at most 50 MB.

## Moderation

Moderators see **Moderation** in the canvas and kiosk windows, and **Clear area** on the canvas toolbar.

- **Log:** every moderator action in words: who did it, when, and the optional note. Use **Bring back** on a
  drawing a moderator removed. The log can't be edited or deleted by anyone.
- **Locks:** lock the canvas or the website draft. Members then can't draw or save the draft, and moderators still
  can. Viewing is never locked. A lock is announced at once, so windows that are already open show it without being
  reopened.
- **Moderators:** the owner appoints and removes moderators. Other moderators only see the list.
- **Clear area:** drag a rectangle on the canvas, add an optional note, confirm. Every drawing touching the area is
  hidden for everyone. A cleared area can't be brought back in one step yet. Each drawing would have to be restored
  separately, and the log offers **Bring back** only for single removed drawings.

## Setup

The Hall lives in these migrations in `supabase/migrations/`, applied in order after the Phase 4 and 5 ones:

| Migration | Adds |
|---|---|
| `20261210090000_community_hall_core.sql` | A Hall for every town (existing and new), moderators, the moderation log, the Hall's Realtime channel (`hall:<uuid>`) rules |
| `20261215090000_community_canvas.sql` | Drawings, the change log, add, hide, restore, clear and lock, viewport and catch-up reads, announcements |
| `20261220090000_community_canvas_order.sql` | Changes committed in order |
| `20261225090000_community_website.sql` | Draft, revisions, publish and rollback, draft lock, the `community-assets` bucket and its policies |
| `20261228090000_community_lock_hints.sql` | Lock changes announced on the Hall channel |

**Where they are applied:** all five are on the test project (four were applied before 2 December 2026, the lock
hints on 2 December). No production project exists yet. Apply them through the CLI after a dry run, never in the
dashboard, and only to a project you have confirmed is the right one (see `docs/ACCOUNTS.md`).

`npm run dev:local` runs WebTown against the local Supabase stand-in with every migration, so the Hall works there
with no project. Open a second browser or a private window and join through an invitation to try it with two players.

## Testing

See "Community Hall" in `docs/TESTING.md`. In short:

- **`npm test`:**
  - the database rules, on PGlite with several roles (`canvas-schema.test.ts`,
    `community-website-schema.test.ts`, and the Hall part of `multiplayer-schema.test.ts`);
  - the canvas engine, the windows and the moderation panel.
- **`npm run test:multiplayer`:** two real browsers on the stand-in. The Hall spec covers entering, presence and the
  kiosk. The canvas spec covers drawing together. The website spec covers the draft and publishing. The moderation
  spec covers removing, bringing back, locking and clearing.
- **`npm run test:e2e`:** the Hall stays closed without an account, in Chromium, Firefox and WebKit.
- **`npm run test:live`** (a real Supabase test project): `tests/live/hall.spec.mjs` checks that the database's
  canvas and lock announcements reach the other player.

## Not verified yet, and known limits

- **The Hall's live announcements on real Supabase are verified (H5).** `tests/live/hall.spec.mjs` shows Supabase
  delivers the database's `realtime.send` announcements on `hall:<uuid>`: another player had a stored stroke within
  about a second and heard of a lock within 0.2 s, in 2 of 2 runs. The `website` announcement goes the same way but has
  no live test of its own.
- **Clearing an area** can't be undone in one step (see Moderation).
- **The art:** the kiosk and the easel use the computer and notebook art from the houses.
- **The stand-in is not Supabase.** It runs the real migrations and policies on PGlite in memory, and everything is
  reset when it stops.
