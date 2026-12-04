# WebTown

> **Don't scroll the internet. Explore it.**

WebTown is a browser-based, top-down 2D pixel-art world where every house can become someone's personal website. Instead of discovering people through profiles and feeds, visitors explore a shared town, enter homes and discover the spaces people create.

**Play it:** [https://www.webtown.run.place](https://www.webtown.run.place)

## Demo

Watch the WebTown walkthrough on YouTube:

[![WebTown demo](https://img.youtube.com/vi/U1b2T-IbTJ4/maxresdefault.jpg)](https://youtu.be/U1b2T-IbTJ4?si=SbYGnMnDl4IxdIsJ)

[Watch the demo on YouTube](https://youtu.be/U1b2T-IbTJ4?si=SbYGnMnDl4IxdIsJ)

## What is WebTown?

WebTown brings back the spirit of the early personal web: homepages, guestbooks and small web neighbourhoods. A player explores a town, walks into a house and finds the resident's personal space: their room, their website on the computer and their drawings in the Sketchbook.

## What you can do today

- **Start at once as a guest.** No sign-up: the first visit creates a guest account and your own town with seven houses. `house-a` is yours.
- **Walk the town.** A pixel-art village with day and night, a Halloween night, collisions and a following camera.
- **Enter houses.** Press **E** at a door; leave by the door and you are back where you were.
- **Furnish your house.** Select, drag, add and remove furniture in your own house, then save. Other houses are read-only.
- **Write your website.** The computer opens the Site Studio: HTML pages, one shared `style.css` and your own images, with a live preview at desktop and phone widths. Start from a blank site or a classic personal homepage.
- **Draw in the Sketchbook.** WebTown Paint, a late-1990s style paint program: pencil, brush, airbrush, fill, shapes, text, a 28-colour palette, undo and redo, PNG export. Up to 50 drawings per house.
- **Play together.** Invite others into your town with a code or link (up to seven players, one house each). You see each other walk, wave (**Q**) and send emotes, and you can visit each other's houses, websites and drawings.
- **Pick your look.** Six characters, chosen in the account window.
- **Use the Community Hall.** The church is your town's shared space: a canvas everyone draws on, a community website the town writes together, and moderation tools for the town's owner and moderators.

What this version does not do yet:

- **Accounts with an email are not offered.** A guest account lives in the browser that created it: clearing that browser's data, or using another device, starts a new guest.
- Towns are private to the players you invite. There is no public directory of towns or houses.
- Resident websites never run JavaScript and make no network requests (see Security below).

## Technology

| Technology | Responsibility |
| --- | --- |
| React 19 + Vite | Web application shell and interface |
| TypeScript (strict) | Application and game logic |
| Phaser 3 | Game rendering, scenes, movement, camera and collisions (Arcade physics) |
| CodeMirror 6 | The Site Studio's code editor (loaded only when an owner opens it) |
| Supabase | Authentication (guests), PostgreSQL with Row Level Security, Storage and Realtime |
| Cloudflare Pages | Hosting, security headers and automatic deploys |
| Vitest, PGlite, Playwright | Unit and database (RLS) tests, browser tests in Chromium, Firefox and WebKit |

Phaser owns the game canvas. React owns everything else: the account window, the town window, the Site Studio, the Sketchbook and the dialogs. The two talk only through a small event bridge.

## Security

- **Resident websites are untrusted code.** They are rendered only inside a two-layer sandboxed iframe, never in WebTown's own page. Their JavaScript is removed and never runs, and they make no network requests: images reach them only as `data:` URLs built by WebTown. External links open only after the player confirms.
- **The database is the authority.** Every table has Row Level Security: players read only the towns they belong to, and only a house's owner can change its furniture, website and drawings. Ownership, membership and moderator roles come from the signed-in user (`auth.uid()`), never from what the browser sends.
- **Only public keys ship.** The site has the Supabase project URL and its publishable key; the secret (service role) key is never in the repository, a `VITE_` variable or the bundle, and the app refuses one.
- **Strict Content-Security-Policy.** No inline or third-party scripts (Cloudflare Turnstile is the one allowed origin), and connections only to WebTown's own Supabase project. The headers are generated at build time (`src/build/security-headers.ts`).

Known limits of this version (free Supabase plan): abuse controls such as per-player storage quotas are not in place yet, and players in the same town are trusted for their own position. See `docs/MULTIPLAYER.md` and `docs/ACCOUNTS.md`.

## Getting started

### Prerequisites

- Node.js 22.12 or later
- npm
- Git

### Run locally

```bash
git clone https://github.com/Orange-Sreejon/WebTown.git
cd WebTown
npm install
npm run dev
```

Vite will print the local development URL in the terminal.

Without further setup WebTown saves to this browser only. For accounts, invitations and two-player play while you
develop, run `npm run dev:local`: it starts a local Supabase stand-in, so nothing touches the live game. The dev
and preview servers refuse WebTown's production Supabase project unless you explicitly allow it; see
[docs/ACCOUNTS.md](docs/ACCOUNTS.md) and [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md).

### Useful scripts

```bash
npm run dev       # Start the development server (no backend: this device only)
npm run dev:local # Development server plus a local Supabase stand-in (accounts, multiplayer)
npm run build     # Create a production build (fails if a file outside the asset allowlist would ship)
npm test          # Unit, component and database (RLS) tests
npm run test:e2e  # Browser tests with the real game (Chromium, Firefox, WebKit)
npm run test:prod # The production build under its real security headers, against the local stand-in
npm run test:multiplayer # Two players in two browsers, against a local Supabase stand-in
npm run test:live # Tests against a real Supabase project; opt-in per run, writes real data (see docs/ACCOUNTS.md)
```

## Deployment

WebTown is a static site. The production site is **https://www.webtown.run.place**.

| Part | Setting |
| --- | --- |
| Hosting | Cloudflare Pages, project `webtown`, connected to this GitHub repository |
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Backend | Supabase project `rgfyrngksyleguermote` (Singapore), the only production backend |
| Custom domain | `www.webtown.run.place`: a CNAME to `webtown.pages.dev` at FreeDomain.one (DNS is not managed by Cloudflare). HTTPS certificate provisioned by Cloudflare. The bare domain `webtown.run.place` is not active, because the DNS provider does not allow a CNAME at the root. |

**How a change goes live:** develop locally, commit, and merge into `main` on GitHub. Cloudflare Pages notices the
new commit, runs `npm run build` and publishes `dist` to production; GitHub shows the result as a "Cloudflare Pages"
check on the commit. Pushes to other branches get their own preview URL.

**Build variables** (Cloudflare Pages > Settings > Variables and Secrets). Vite builds them into the JavaScript, so
they are read at build time: after changing one, retry the deployment.

| Variable | Production | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `https://rgfyrngksyleguermote.supabase.co` | The Supabase project. The build also writes it into the CSP's `connect-src`. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the project's publishable key | Browser access, limited by Row Level Security. Never the secret key. |
| `VITE_EMAIL_ACCOUNTS` | `off` | Guest-only build: no email sign-up, log-in or upgrade is offered. |
| `VITE_TURNSTILE_SITE_KEY` | optional | Cloudflare Turnstile site key, for Supabase's CAPTCHA protection on sign-ins. |

- A Cloudflare build of `main` **fails** if the Supabase URL or key is missing or invalid, instead of quietly
  publishing WebTown without a backend (`src/build/production-guard.ts`).
- Preview builds get no variables: they run without a backend, so preview links never write to production.
- The build writes `dist/_headers` (CSP, HSTS, framing and permission rules), which Cloudflare Pages applies.

**Database changes** are new files in `supabase/migrations/`, tested on PGlite and the local stand-in first, then
applied with the Supabase CLI naming the project explicitly (`db push --remote=rgfyrngksyleguermote --dry-run` before
the real push). Never change the schema in the dashboard, and never run `supabase config push` against production:
`supabase/config.toml` holds local development settings. Setup details: [docs/ACCOUNTS.md](docs/ACCOUNTS.md).

## Controls

- **W / A / S / D** or **Arrow keys**: move your character.
- **E**: enter a house, use the computer or the Sketchbook.
- **Q**: wave to the player next to you (in a shared town).
- Use the in-game interaction prompt when you approach an entrance or an object.

## Roadmap

Built so far: the town, houses and interiors, the furniture editor, personal websites, the Sketchbook, guest
accounts and saved content, invitations and multiplayer, and the Community Hall.

Next directions:

- **Accounts with an email**, so a guest can keep their town on any device.
- **Abuse controls:** CAPTCHA on sign-ins, per-player storage quotas and rate limits.
- **Community:** guestbooks and public discovery of towns and houses.
- **World builder:** tools to customise maps and place objects.
- **Property system:** optional virtual house allocation, renting or trading, while keeping ownership separate from personal identity.
- **Proximity voice:** distance-based communication with clear privacy controls.

## Development principles

- Keep the game world separate from the ordinary web application UI.
- Build and verify one phase at a time.
- Review AI-generated changes instead of accepting them blindly.
- Keep the application runnable after each milestone.
- Document asset sources and redistribution permissions before publishing assets.
- Keep a person's website and notebook separate from the house itself, so transferring a house never transfers someone's identity or content.

## Assets and licensing

> **The MIT license in the root [LICENSE](LICENSE) file applies to original WebTown source code and documentation authored for this project by Orange Sreejon. It does not grant rights to third-party artwork, sprites, fonts, audio or other assets. Those remain under their respective creators' licences and may have separate restrictions. See [docs/ASSETS.md](docs/ASSETS.md) before reusing or redistributing any assets.**

WebTown's look comes from third-party art that is kept in this repository and served by the game. **The creators were not asked, and the licences of most of these packs do not clearly allow redistributing the files.** Some licences also restrict commercial use. Having the files here does not mean they are cleared for reuse: if you fork this repository or host the game yourself, you take on the same unresolved terms. If you made any of this art and want a file removed or replaced, please open an issue.

`docs/ASSETS.md` records, for every pack, which files the game loads, the licence as written and its current status. A production build ships only the files on an explicit allowlist and fails if anything else would be included (`src/build/production-assets.ts`).

### Credits

- **Tileset art:** [Pixeljad](https://pixeljad.itch.io/villagetopdown), *Tileset Village Top Down*.
- **Character sprite:** [nanasha](https://nanasha.itch.io/nashas-tiny-cast-village-folk), *Nasha's Tiny Cast: Village Folk* (the traveller).
- **Outdoor props and animals:** [Kenmi](https://kenmi-art.itch.io/cute-fantasy-rpg), *Cute Fantasy* (free version).
- **Market props:** reodesuxz, *Pixel Medieval Market Props*.
- **Halloween pumpkins:** [Grajo](https://grajopx.itch.io).
- **Maple tree:** *Farm RPG FREE 16x16 - Tiny Asset Pack*, probably by [Maeve](https://maevedevs.itch.io/farm-rpg) (not verified).
- **Interior sheets and six player character sheets:** creator not recorded.
- **Sound:** original, synthesised in code by this project.

## Contributing

Contributions, feedback and ideas are welcome. For substantial changes, open an issue first to discuss the proposed scope. Keep pull requests focused and include relevant tests or verification notes.

## Project

Built for **Kiroween 2026 — Resurrection**.

**WebTown — Don't scroll the internet. Explore it.**
