# WebTown

> **Don't scroll the internet. Explore it.**

WebTown is a browser-based, top-down 2D pixel-art world where every house can become someone's personal website. Instead of discovering people through profiles and feeds, visitors explore a shared town, enter homes and discover the spaces people create.

## Demo

Watch the WebTown walkthrough on YouTube:

[![WebTown demo](https://youtu.be/U1b2T-IbTJ4?si=SbYGnMnDl4IxdIsJ/maxresdefault.jpg)](https://youtu.be/U1b2T-IbTJ4?si=SbYGnMnDl4IxdIsJ)

[Watch the demo on YouTube](https://youtu.be/U1b2T-IbTJ4?si=SbYGnMnDl4IxdIsJ)

## What is WebTown?

WebTown brings back the spirit of the early personal web: homepages, guestbooks and small web neighborhoods. A player explores a town, approaches a house and enters the resident's personal space.

The intended experience is:

1. Walk around the shared town.
2. Approach a house and enter it.
3. Explore the interior and its objects.
4. Visit the owner's personal website through an in-world computer.
5. Read public notes and writing through an in-world book or notebook.

The town and house interiors form the foundation. Personal website and notebook content systems are planned as a later stage.

## Current prototype

The current prototype and supplied demo footage showcase:

- A top-down pixel-art town with roads, houses, trees, paths and decorations.
- A player character with keyboard movement.
- Camera follow/zoom and world collision handling.
- A day/night environment, including a Halloween night presentation.
- A house interior prototype with furniture and in-world computer and book props.

This is an actively developed project. The demo is a short capture of the prototype, not a claim that every item on the longer-term roadmap is already implemented.

## Technology

The project brief defines the following architecture and stack:

| Technology | Responsibility |
| --- | --- |
| React + Vite | Web application shell and interface |
| TypeScript | Application and game logic |
| Phaser 3 | Game rendering, scenes, movement, camera and collisions |
| Tailwind CSS | Styling for regular web UI |
| Supabase (planned) | Authentication, PostgreSQL, storage and realtime features |
| Vitest / Playwright | Unit and browser end-to-end testing |

Phaser is responsible for the game world. React is responsible for normal application UI such as world selection, editors and website/notebook panels. User-created content should use safe, predefined components rather than executing arbitrary HTML or JavaScript in the game origin.

## Getting started

### Prerequisites

- Node.js
- npm
- Git

### Run locally

```bash
git clone <your-repository-url>
cd webtown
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
npm run test:live # Tests against a real Supabase project; opt-in per run, writes real data (see docs/ACCOUNTS.md)
npm run test:multiplayer # Two players in two browsers, against a local Supabase stand-in
```

## Controls

- **W / A / S / D** or **Arrow keys** — move your character.
- **E**: enter a house, use the computer or the Sketchbook.
- **Q**: wave to the player next to you (in a shared town).
- Use the in-game interaction prompt/key when approaching an interactive entrance or object, where available.

## Roadmap

The project is being developed in stages. The broader direction includes:

- **Personal spaces:** owner websites, notebooks and a basic content editor.
- **Accounts and persistence:** registration, worlds, memberships, house assignment and saved content.
- **Multiplayer:** invitations, shared presence and synchronized movement.
- **Community:** guestbooks, public discovery and moderation.
- **World builder:** tools to customize maps and place objects.
- **Property system:** optional virtual house allocation, renting or trading, while keeping ownership separate from personal identity.
- **Proximity voice:** distance-based communication with clear privacy controls.

These are roadmap goals, not all current features.

## Development principles

- Keep the game world separate from the ordinary web application UI.
- Build and verify one phase at a time.
- Review AI-generated changes instead of accepting them blindly.
- Keep the application runnable after each milestone.
- Document asset sources and redistribution permissions before publishing assets.
- Keep a person's website and notebook separate from the house itself, so transferring a house never transfers someone's identity or content.

## Assets and licensing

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
