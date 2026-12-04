# WebTown accounts (Phase 4): setting up Supabase

WebTown runs on this device only until it is given a Supabase project. With one, every player is signed in at
once as a guest, gets their own world and house in the database, and can later add an email to keep their
progress. Spec: `.kiro/specs/phase4-accounts/`.

## 1. A project

Create a Supabase project (use a separate **test** project for `npm run test:live`). Then, in the dashboard:

| Where | Setting | Why |
|---|---|---|
| Authentication > Sign In / Providers | **Allow anonymous sign-ins**: on | Guests |
| Authentication > Sign In / Providers | **Allow manual linking**: on | A guest links an email to their own user |
| Authentication > Sign In / Providers > Email | **Confirm email**: on (off only in the test project) | Guests confirm the email they link |
| Authentication > URL Configuration | **Site URL** and **Redirect URLs**: where WebTown is served (e.g. `http://localhost:5173`, your production URL) | Confirmation links bring players back |
| Authentication > Attack Protection | CAPTCHA or Turnstile, recommended before going public | Anonymous sign-ins can be abused to fill the database |

`supabase/config.toml` holds the same settings for a local stack.

## 2. The schema

Apply `supabase/migrations/*.sql` in file-name order, either with the CLI:

```
npx supabase link --project-ref <ref>
npx supabase db push
```

or by pasting each file, in order, into the dashboard's SQL editor. Never change the schema in the dashboard by hand;
add a migration file instead.

The migrations create the tables, every RLS policy, the functions the app calls and the two private Storage
buckets (`website-assets`, `artworks`). They are tested against real PostgreSQL in `npm test`
(`src/cloud/database/schema.test.ts`, on PGlite with a shim of Supabase's `auth` and `storage` schemas).

How the functions are built (all nine migrations; checked in the December 2026 security review):

- The Phase 4 save and read functions (`save_website`, `save_artwork`, `get_house_layout`, ...) are **security
  invoker**: they run as the signed-in player, so RLS applies to them.
- **Security definer** (they run as their owner, so RLS does not apply inside them): `bootstrap_player`, every
  Phase 5 world and invitation function (`join_world`, `create_world_invite`, `remove_world_member`, ...), every
  Community Hall, canvas and community website function, and the `private` helpers used by policies
  (`is_world_member`, `owns_house`, `house_path_allows`, ...). Each one takes the caller from `auth.uid()` and checks
  membership, ownership or the moderator role itself before touching a row; none trusts a user id passed in.
- Every function sets `search_path = ''` and names every object with its schema. App functions are executable by
  `authenticated` only (revoked from `anon` and `public`); `anon` cannot use schema `private` at all, and the
  definer helpers that act on any ids they are given (`drop_member`, `player_context`, ...) are executable by nobody.
- `.kiro/steering/security.md` still says functions are invoker except `bootstrap_player`; that sentence predates
  Phase 5 and the Community Hall.

## 3. The app

**Production** is the Singapore project `rgfyrngksyleguermote`. Its URL and publishable key are set only in
Cloudflare Pages (Settings > Variables, Production). A Cloudflare build of `main` fails if they are missing or
invalid (`src/build/production-guard.ts`), so WebTown never goes live in "this device only" mode by mistake.

**Local development does not use Supabase.** Leave `VITE_SUPABASE_URL` empty in `.env.local`: `npm run dev` then
runs on this device only, and `npm run dev:local` gives accounts and multiplayer against a local stand-in (the real
migrations on PGlite, wiped on exit). The dev server and `npm run preview` refuse the production project, and
refuse to serve a build made for it, unless the shell sets `WEBTOWN_ALLOW_PRODUCTION=1` for that one command (an
`.env` file cannot give this permission).

To point a local build at another project, copy `.env.example` to `.env.local` and set:

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Only the **publishable** key. The secret (service role) key must never be in a `VITE_` variable, in the
repository or in the bundle; WebTown refuses to start with one.

Two launch switches, both public values:

| Variable | Effect |
|---|---|
| `VITE_EMAIL_ACCOUNTS=off` | A guest-only build: no sign-up, log-in or "add an email" is offered, and the account window says email accounts aren't available. Use it while the project has no custom SMTP (Supabase's own mailer only reaches the project's team). Also turn the Email provider off in the project, so the server refuses email sign-ups too. |
| `VITE_TURNSTILE_SITE_KEY=<site key>` | Every guest sign-in, log-in and sign-up gets a Cloudflare Turnstile token, for Authentication > Attack Protection > CAPTCHA (provider Turnstile, with the matching **secret** key entered in the Supabase dashboard only). Without CAPTCHA turned on in the project the token is ignored; with CAPTCHA on and no site key, sign-ins are refused. |

## 4. Checking it

- `npm test`: schema, RLS (several users, guests and permanent), functions, cloud repositories, local import,
  session and account UI.
- `npm run test:live` (`WEBTOWN_LIVE_SUPABASE_URL` and `WEBTOWN_LIVE_SUPABASE_KEY` from `.env.live.local`; project
  with "Confirm email" off): guest start, reload keeps the same guest and town, furniture and drawings persist, upgrade
  keeps the user id, log out and back in, an email already registered is not merged, and one player's token
  cannot read or change another's house.
  - Nothing runs unless the shell sets `WEBTOWN_LIVE=1` for that command; `.env.live.local` cannot turn it on.
  - The tests create guests, accounts, worlds and files. Against the production project they are refused unless the
    shell also sets `WEBTOWN_LIVE_ALLOW_PRODUCTION=1`: `WEBTOWN_LIVE=1 WEBTOWN_LIVE_ALLOW_PRODUCTION=1 npm run
    test:live`. The same applies to `WEBTOWN_PROD_LIVE=1 npm run test:prod` and `node tests/live/expired-invite.mjs`.

## What lives where

| Data | Table | Binary |
|---|---|---|
| Profile and settings | `profiles` | |
| World, members, houses and who owns which | `worlds`, `world_members`, `houses` | |
| Furniture | `house_layouts` (item list as JSONB, revision) | |
| Website | `websites`, `website_pages`, `website_assets` | `website-assets/{world}/{house}/{asset}` |
| Sketchbook | `artworks` | `artworks/{world}/{house}/{file}.png` |
| Device data already copied | `local_imports` | |

## Housekeeping

Guests who never come back stay in `auth.users`. Supabase has no automatic cleanup; to remove guests older than 30
days (and, by cascade, everything they own), run as an administrator:

```sql
delete from auth.users where is_anonymous is true and created_at < now() - interval '30 days';
```

Storage files of deleted users are not removed by that cascade; delete their folders from the two buckets too.
