# WebTown Asset Documentation

## Summary

WebTown uses art from several third-party packs, a few sheets whose origin is not recorded, and sound that
the project synthesises itself. Licence details were read from the files in each download or from the itch.io
listing pages.

### Status of every asset in use (read this first)

The game loads **78 image files**. They stay in the repository and in the production build because they make up
the look of WebTown. **Keeping a file here does not mean its licence allows publishing it.** Where the last
column says "not cleared", nobody has asked the creator or received permission, and the licence text as quoted
below does not clearly allow redistributing the file in a public repository or on a public website. The owner
chose to keep these assets, and chose not to contact the creators.

| Pack | Files loaded | Licence as written | Status |
|------|-------------:|--------------------|--------|
| 1. PIXELJAD Tileset Village Top Down | 30 | itch.io listing only, no licence file. Commercial use allowed; may not distribute or sell the assets; attribution required | Kept. **Not cleared** for public redistribution |
| 2. Nasha's Tiny Cast (`traveller.png`) | 1 | Bundled `LICENSE.txt` (not stored in this repo): use in games allowed; no redistribution of the assets on their own | Kept. **Not cleared**; low risk, credit given |
| 3. Cute Fantasy (Free) | 8 | `read_me.txt`: **non-commercial use only**; no redistribution or resale, even if modified | Kept. **Not cleared**; also rules out selling or monetising WebTown with these files |
| 4. Farm RPG FREE 16x16 (Maple Tree) | 1 | None included, none verified | Kept. **Terms unknown** |
| 5. Pixel Medieval Market Props (reodesuxz) | 28 | `LICENSE.txt`: commercial use allowed; no redistribution of the files, modified or not | Kept. **Not cleared**; only the 28 used files remain |
| 6. Halloween Pumpkins (Grajo) | 1 | `readme.txt`: commercial and non-commercial use; no resale | Kept. Redistribution not addressed; **not cleared** |
| 7. Interior sheets (`work`, `work3`, `work4`) | 3 | The owner states the redistribution rights are confirmed; creator and terms are not recorded here | Kept. **Source and terms not recorded** |
| 8. Player character sheets (six looks) | 6 | Unknown. Supplied as chat attachments; no creator or licence | Kept. **Provenance unknown** |
| 9. Sound | 0 | Original, synthesised in code | Project-owned |

The 78 files are the paths in `AssetPaths` (`src/game/config/AssetKeys.ts`) plus the six character sheets in
`SHEET_LOOKS` (`src/game/systems/avatars.ts`). Anyone who forks the repository or re-hosts the site inherits the
same unresolved terms. If a creator asks for a file to be taken down, the file should be removed or replaced
promptly; every loaded path is listed in the two files above.

Unused packs, archives and files were moved out of the repository: see "Removed files" at the end of this
document. What a production build may contain is enforced by the build: see "Production build safeguard".

---

## Asset Pack 1 — TILESET VILLAGE TOP DOWN

| Field       | Value |
|-------------|-------|
| Creator     | PIXELJAD |
| Source      | https://pixeljad.itch.io/villagetopdown |
| Download    | Free (no payment required) |
| Licence     | Custom – see terms below |
| Attribution | Required: credit "Pixeljad" / @pixeljad (Instagram) |
| Status here  | 30 files loaded by the game. **Not cleared** for public redistribution (see Summary). The 8 unused files (terrain sets 1-5, the two curve sets, the thank-you card) were moved out of the repository. |

### Licence Terms (from itch.io listing — no bundled licence file)

**Permitted:**
- Use in non-commercial and commercial projects.
- Adapt and/or modify assets to match your project.

**Prohibited:**
- Distribute or sell assets directly, even if modified.
- Claim assets as your own original work.
- Use in crypto / NFT / metaverse-related projects.

> ⚠️ **REDISTRIBUTION FLAG**: No licence file is bundled with this pack.
> Terms were read from the itch.io listing page only. The listing does not
> explicitly address open-source game repositories. Publishing the raw PNG
> files in a public git repository may constitute redistribution. Confirm
> with the creator before making the repository public with these assets
> committed. Consider `.gitignore`-ing the raw asset folder or hosting
> assets separately for public releases.

### File Inventory

All files are in `TILESET VILLAGE TOP DOWN/` (project source copy).
Planned deployment path: `public/assets/tilesets/village-top-down/`

Each tile asset exists in DAY and NIGHT variants.

#### Ground / Terrain Tiles (16×16 px each)

| File                     | Dimensions | Notes |
|--------------------------|-----------|-------|
| GRASS TILE - DAY.png     | 16×16     | Base ground fill |
| GROUND TILE - DAY.png    | 16×16     | Dirt/path fill |
| WATER TILE - DAY.png     | 16×16     | Water fill |
| GRASS DETAIL 1–6 - DAY   | 16×16     | Decorative overlays |
| GROUND DETAIL 1–5 - DAY  | 16×16     | Decorative overlays |
| WATER DETAIL 1–5 - DAY   | 16×16     | Water surface details |
| FENCE 1 - DAY.png        | 16×16     | Fence segment |
| FENCE 2 - DAY.png        | 16×16     | Fence variant |

#### Terrain Sets (multi-tile sheets)

| File                          | Dimensions | Notes |
|-------------------------------|-----------|-------|
| TERRAIN SET 1 - DAY.png       | 48×48     | 3×3 tiles at 16px = road/pavement autotile set |
| TERRAIN SET 2 - DAY.png       | 48×48     | 3×3 tiles at 16px |
| TERRAIN SET 3 - DAY.png       | 48×64     | 3×4 tiles at 16px |
| TERRAIN SET 3 CURVES - DAY.png| 32×32     | 2×2 curve corners |
| TERRAIN SET 4 - DAY.png       | 48×64     | 3×4 tiles at 16px |
| TERRAIN SET 4 CURVES - DAY.png| 32×48     | 2×3 curve corners |
| TERRAIN SET 5 - DAY.png       | 48×48     | 3×3 tiles at 16px |

#### Structures (sprite images, not tileable)

| File                 | Dimensions | Notes |
|----------------------|-----------|-------|
| HOUSE 1 - DAY.png    | 80×112    | House: 5 tiles wide × 7 tiles tall at 16px |
| HOUSE 2 - DAY.png    | 128×112   | Larger house: 8×7 tiles |
| CHURCH - DAY.png     | 128×112   | 8×7 tiles |
| BRIDGE - DAY.png     | 96×48     | 6×3 tiles |
| STAIRS - DAY.png     | 32×64     | 2×4 tiles |
| PIT - DAY.png        | 32×48     | 2×3 tiles |

#### Vegetation

| File              | Dimensions | Notes |
|-------------------|-----------|-------|
| TREE 1 - DAY.png  | 48×48     | 3×3 tiles |
| TREE 2 - DAY.png  | 48×48     | 3×3 tiles |
| TREE 3 - DAY.png  | 48×48     | 3×3 tiles |

#### Source File

| File                              | Notes |
|-----------------------------------|-------|
| TILESET VILLAGE TOP DOWN.psd      | Photoshop source — not for web deployment |

### Tile Size Determination

All tile-based assets are consistent multiples of **16×16 pixels**. Structures
and terrain sets are 2–8 tiles wide/tall. The base tile unit for this pack is
**16×16 px**. The (THANK YOU).png (400×400) is a creator thank-you card, not
a game asset.

### Transparency

All PNGs confirmed to be pixel art on transparent backgrounds (structural
assets) or opaque fills (ground tiles). No white-matte artefacts observed
in naming conventions — assumed standard PNG alpha.

---

## Asset Pack 2 — Nasha's Tiny Cast: Village Folk v1.0

| Field       | Value |
|-------------|-------|
| Creator     | nanasha (Nasha) |
| Source      | https://nanasha.itch.io/nashas-tiny-cast-village-folk |
| Download    | Free (no payment required) |
| Licence     | Custom – bundled as `LICENSE.txt` |
| Attribution | Not required, but appreciated |
| Status here  | Only `traveller.png` is loaded. **Not cleared** for public redistribution (see Summary). The raw download is not in the repository. |

### Licence Terms (from bundled `LICENSE.txt`)

**Permitted:**
- Use in personal and commercial projects (games, apps, videos, printed materials).
- Modify, recolour, crop, combine and scale the assets.
- Use in projects you sell, as long as the assets are part of a larger work.

**Prohibited:**
- Resell, share, sublicense or redistribute assets on their own or as part of
  another asset pack, template, or on any marketplace or free asset site.
- Claim assets as your own original work.
- Use to train machine-learning or AI models.

> ✅ **REDISTRIBUTION STATUS**: Bundled licence explicitly permits commercial
> use and modification. The prohibition is against redistributing the assets
> *as assets* (i.e., selling or sharing the sprite files themselves). Including
> them as compiled/served files in a game application is within the licence
> terms. Publishing raw sprite files in a public git repository remains a grey
> area — the same caution as Pack 1 applies. Consider `.gitignore` for raw
> asset sources; serve compiled/copied assets from `public/` only.

### Character Roster (24 characters)

baker_woman, beekeeper, blacksmith, carpenter, chicken_boy, farmer,
fisherman, flower_girl, grandma, herbalist, innkeeper, little_boy,
little_girl, mayor, milkmaid, miller, orchard_girl, potter,
shepherd_girl, tailor, traveller, village_elder, watchman, woodcutter

### Frame Specification

Each character has **12 PNG frames** (individual, `characters/<name>/`):

```
<name>_<direction>_<frame>.png
  direction: down | left | right | up
  frame:     1 (left step) | 2 (stand) | 3 (right step)
```

- Frame dimensions: **48×64 px** per cell
- Transparent background
- Feet sit 2 px above the bottom edge in the standing frame
- All frames share the same cell size — no per-frame offset needed

### Walk Animation

Play frames **1 → 2 → 3 → 2** in a loop at ~6 FPS for walking.
Show frame **2** alone when standing still.

### Spritesheets

| File                              | Dimensions | Layout |
|-----------------------------------|-----------|--------|
| `$<name>.png` (24 files)          | 144×256   | 3 cols × 4 rows, RPG Maker MV/MZ single-char format. Rows: down, left, right, up |
| `tiny_cast_village_folk_1.png`    | 576×512   | 8 chars × 2 rows (4 across), standard RPG Maker sheet |
| `tiny_cast_village_folk_2.png`    | 576×512   | Same layout |
| `tiny_cast_village_folk_3.png`    | 576×512   | Same layout |

**For Phaser**: Use the individual `$<name>.png` spritesheets. Each is
144×256 with frameWidth=48, frameHeight=64, 3 columns × 4 rows. Row order
is down (0), left (1), right (2), up (3). Frame indices 0–2 = down, 3–5 = left,
6–8 = right, 9–11 = up.

### Planned Player Character

**traveller** — the most versatile/neutral character for a player avatar.

---

## Asset Compatibility

| Concern | Assessment |
|---------|-----------|
| Tile grid | Tileset: 16×16 px grid. Characters: 48×64 px cells. Compatible — characters are 3 tiles wide, ~4 tiles tall. |
| Art style | Both packs are top-down pixel art. The tileset uses a flatter style; characters use a slight chibi perspective. Acceptable for this phase. |
| Scaling | Both must be scaled with **nearest-neighbour** (no antialiasing) to stay crisp. |
| Day/Night | Tileset provides both variants. Phase 1 uses DAY variants only. |
| Transparency | All character frames have transparent backgrounds. ✅ |

---

## Redistribution Risk Summary

| Pack | Risk Level | Reason |
|------|-----------|--------|
| Tileset Village Top Down (PIXELJAD) | 🔴 High | No bundled licence file. Terms from itch.io listing only. No explicit open-source/public-repo clause. |
| Tiny Cast Village Folk (nanasha)    | 🟡 Medium | Bundled licence permits game use. Prohibition is on redistributing *as assets*. Public repo commits are a grey area. |

**Recommendation**: Do not commit raw asset files to a public repository
without explicit creator permission or confirmed open licence. Keep assets
in `.gitignore` for the public remote, or serve them via a CDN/object store
rather than the git repo. For this private development phase, local use is
within both licences.

**Owner decision (November 2026):** the repository is public and the assets above are kept in it and served by
the game, without permission from the creators, to preserve how WebTown looks. The recommendation above was
**not** followed. Treat the status table under "Summary" as the current position.

---

## Attribution (required for PIXELJAD tileset)

If this project is published or publicly demonstrated, the following credit
must be included:

> Tileset art by **Pixeljad** — https://pixeljad.itch.io/villagetopdown
> Character sprites by **nanasha** — https://nanasha.itch.io/nashas-tiny-cast-village-folk (credit appreciated, not required)

The same credits, with the other packs, are in the "Credits" section of `README.md`. The game has no credits
screen.

---

## Asset Pack 3 — CUTE FANTASY (Free)

| Field       | Value |
|-------------|-------|
| Location    | `public/assets/Cute_Fantasy_Free/` |
| Licence file| `read_me.txt` (bundled) |
| Licence     | **Non-commercial use only.** Modification allowed. Redistribution and resale prohibited, even if modified. |
| Creator     | Kenmi, https://kenmi-art.itch.io/cute-fantasy-rpg (the listing repeats the free-version terms above and asks for credit) |
| Status here | 8 files loaded by the game. **Not cleared** for public redistribution (see Summary). The 15 unused files (enemies, player, tiles, three unused decor sheets) were moved out of the repository; `read_me.txt` stays. |

### Files used in game

| File | Use |
|------|-----|
| `Outdoor decoration/House_1_Wood_Base_Blue.png` (96×128) | Third house type |
| `Outdoor decoration/Bridge_Wood.png` (144×64) | Pond bridge |
| `Outdoor decoration/Oak_Tree.png` (64×80) | Large tree species |
| `Outdoor decoration/Outdoor_Decor_Free.png` (112×192) | 7×12 grid of 16×16 props (signposts, pots, bushes, rocks, logs) — frame indices in `src/game/maps/cute-props.ts` |
| `Animals/{Chicken,Cow,Pig,Sheep}/*.png` (64×64) | 2×2 sheets of 32×32 frames, used in the pasture |

> ⚠️ **Non-commercial only.** This pack cannot be used in a commercial release,
> and the raw files must not be redistributed (including a public git repo).
> If WebTown is ever sold or monetised, these assets must be replaced.

---

## Asset Pack 4 — FARM RPG FREE 16×16 TINY ASSET PACK

| Field       | Value |
|-------------|-------|
| Location    | `public/assets/Farm RPG FREE 16x16 - Tiny Asset Pack/` |
| Licence file| **None bundled** |
| Licence     | **Unverified.** The folder name says "FREE", but no terms are included in the download, so usage rights cannot be confirmed from the files themselves. |
| Creator     | Probably Maeve (Maeve Devs), https://maevedevs.itch.io/farm-rpg, whose devlog names this pack. **Not verified.** That listing's "Full version license" forbids resale and redistribution, forbids AI training and asks for credit; the terms of this free pack were not found |
| Status here | Only `Objects/Maple Tree.png` is loaded. Terms **unknown**. The 14 unused files were moved out of the repository. |

### Files used in game

| File | Use |
|------|-----|
| `Objects/Maple Tree.png` (160×48) | Spritesheet of 5 growth stages, 32×48 each; frame 3 is used as a tree species |

> ⚠️ **Verify before publishing.** Confirm the licence on the download page and
> record it here. Until then, treat it with the same caution as Pack 1.

---

## Asset Pack 5 — PIXEL MEDIEVAL MARKET PROPS (16×16)

| Field       | Value |
|-------------|-------|
| Location    | `public/assets/tilesets/PNG/16x16/` (the pack's `spritesheet.*` files and 64 x 64 copies were moved out) |
| Licence file| `public/assets/tilesets/LICENSE.txt` (bundled) |
| Licence     | Free for use in projects, **no resale or redistribution of the pack itself**. |
| Status here | 28 of the 62 props are loaded. **Not cleared** for public redistribution (see Summary). The 34 unused props, the 62 x4 copies and the sprite sheets (`spritesheet.*`) were moved out of the repository; `LICENSE.txt` and `README.md` stay. |

62 single-tile 16×16 props grouped into `street/`, `stalls/`, `containers/`,
`goods/` and `trade/`. Every file is exactly 16×16 px, so each prop occupies
one map tile — no frame maths needed (unlike the Cute Fantasy decor sheet).

### Files used in game

28 of the 62, loaded as plain images in `BootScene` (see
`MARKET_IMAGE_KEYS` in `src/game/config/AssetKeys.ts`). Only the shops and
street furniture are placed — **no produce is scattered on the grass**, because
each stall sprite already has its goods drawn on it:

| Category | Props | Where they go |
|----------|-------|---------------|
| Stalls | `stall_red`, `stall_green`, `stall_blue` | Three separate shops, spread across the village: main road east of the crossroads, the north street, the pond approach |
| Street | `tent_merchant`, `table_market`, `cart`, `well`, `bench`, `bucket`, `lamp_post`, `sign_post`, `sign_bread`, `hay_bale` | Merchant's tent out in the east park, the well by the north junction, benches at the pond, lamps spaced along the main roads, signposts at the crossroads |
| Containers | `barrel`, `crate`, `wheelbarrow` | One or two beside each stall, wheelbarrow and hay by the pasture |
| Goods | `basket_apples`, `basket_bread`, `sack_grain`, `pumpkin`, `cheese`, `egg_basket`, `wheat_bundle` | Loaded but **not placed** — kept available if a sold-goods prop is ever wanted |

### World scale

The pack draws a whole stall inside one 16×16 cell, so at 1× its props read as
toys next to the 5–8 tile houses. `PROP_SCALE` in
`src/game/maps/town-layout.ts` scales them up, but only the stalls take the
statement size — they are what should read as a shop from across the street:

| Group | Scale | Size |
|-------|-------|------|
| Market stalls (red, green, blue) | 2.5× | 40 px (2½ tiles) |
| Well, tent, hay bale, lamp post, market table | 2× | 32 px (2 tiles) |
| Cart, bench, barrel, crate, wheelbarrow, signposts, bucket | 1.5× | 24 px (1½ tiles) |

Sprites are bottom-anchored so they stand on the ground, and placement checks
every tile their scaled sprite covers.

**Street lamps are the exception.** A lamp keeps its full brightness (no dark
tint) and carries a light instead: a very wide, very soft additive falloff
(`createLampGlow` in `src/game/maps/ambient.ts`) that fades to nothing across
four tiles, so the grass around the post simply brightens with no disc or ring
visible. It starts at zero alpha — the lamps only come up as the day-night
cycle darkens (see `src/game/systems/day-night.ts`, a 15-minute day). Each lamp
is also solid, but only by a thin 10 px box at the base of the post
(`collision-objects.ts`), so you bump into the pole and still walk around it
inside its tile. Lamp posts and the player are **y-sorted** by the point where
they meet the ground (`depthForFeetY` in `GameConfig.ts`): walk behind a post
and it draws over you, walk in front and it passes behind you.

The rest of the set gets a light warm wash so it sits with the Pixeljad tileset
rather than reading as a separate pack. Each prop is tinted with `0xe8e1d4` in
`TownMap` — a near-white multiply, only about a 10% drop in luma, so the
stalls stay bright and readable — and a soft elliptical shadow is drawn under it
so it pools on the grass instead of floating on it.

> Note: a colour-matrix effect (the way the Cute Fantasy houses are
t> harmonised) is deliberately **not** used for these props. With a `preFX`
> pipeline active Phaser bypasses `setTint`, so the two cannot be combined —
> the tint alone is what darkens them.

The rest of the pack (trade items, cloth rolls, fish, wine, extra signs) is
unused, and their files were moved out of the repository (see "Removed files"). To use one, copy it back from the
archive, add an entry in `AssetKeys` (the production allowlist follows from it) and one line in `PLACED_PROPS` in
`src/game/maps/town-layout.ts`.

> ⚠️ The licence prohibits redistributing the pack *as an asset pack*. Serving
the files to the game from `public/` is normal use; the same public-repository
caution as the packs above applies.

---

## Asset Pack 6 — HALLOWEEN PUMPKINS (Grajo)

| Field       | Value |
|-------------|-------|
| Location    | `public/assets/halloween pumpkins/` |
| Creator     | Grajo |
| Source      | https://grajopx.itch.io (itch: `grajopx`) |
| Licence file| `public/assets/halloween pumpkins/readme.txt` (bundled) |
| Licence     | Commercial **and** non-commercial use; modification allowed; **resale of the assets prohibited**. Credit appreciated but not required. |
| Status here | Only `pumpkins-outline.png` is loaded. Redistribution is not addressed by the licence, so **not cleared** (see Summary). `pumpkins-no-outline.png` and the `.aseprite` source were moved out of the repository; `readme.txt` stays. |

### Files used in game

| File | Dimensions | Use |
|------|-----------|-----|
| `pumpkins-outline.png` | 240×224 | 15×14 sheet of 16×16 cells. Only the small-pumpkin block (cols 12–14, rows 0–6) is used — the sheet's large pumpkins overflow their 16×16 cells and would need manual cropping |

Loaded once in `BootScene` as a 16×16 spritesheet (`AssetKeys.HALLOWEEN_PUMPKINS`),
so `frame = row × 15 + column`. The frames used are listed in `PUMPKIN_FRAMES`
(`src/game/config/halloween.ts`). The pack's `pumpkins-no-outline.png`,
`.aseprite` source were unused and have been moved out of the repository (see "Removed files"); the rest of the
loaded sheet is unused.

### Redistribution

The licence allows use and modification in commercial and non-commercial
projects, but **not reselling the assets**. Committing the PNG to a public
repository publishes the raw asset, which is the same caution as Packs 1–5:
confirm with the creator before making the repository public with the asset
folder included, or keep the raw folder out of version control. Serving the
file from `public/` to the game is normal use.

---

## Generated Halloween textures (project-original)

No external asset is used for the rest of Halloween Night Mode. These are
drawn in code (`src/game/maps/halloween-layer.ts`) with hard-edged pixel steps,
so nothing needs a licence:

| Texture | Size | Use |
|---------|------|-----|
| `halloween-moon` | 48×48 | Moon disc with craters, fixed screen-space layer |
| `halloween-star` | 5×5 | Star dot |
| `halloween-bat` | 2 × 11×7 | Two-frame bat silhouette, tween-driven flight |
| `halloween-window-glow` | 18×18 | Hard-stepped warm window light |
| `ambient-lamp-glow` (reused) | 64×64 | Pumpkin light pool; shared with the street lamps |

---

## Halloween Night Mode — timings and developer overrides

All timings live in `src/game/config/halloween.ts`:

- **Cycle:** one in-game day is 15 real minutes (`CYCLE_DURATION_MS`), as before.
- **Periods:** day 06:00–17:59, evening 18:00–19:59, night 20:00–05:59.
- **Halloween visibility:** fade in 20:00–20:30, fully visible 20:30–05:30,
fade out 05:30–06:00, **completely hidden 06:00–19:59** (day and evening).
  The town clock starts at 09:00 and never reads the system clock.

Developer-only time controls (no settings UI, no HUD):

| Control | Effect |
|---------|--------|
| `?time=HH:MM` | Start at that in-game time, e.g. `?time=22:00` |
| `?timeFrozen=1` | Hold that time still (combine with `?time=`) |
| `1` / `2` / `3` | Dev builds only: jump to 09:00 / 18:30 / 22:00 |

---

## Path encoding note

The two packs above contain folder and file names with spaces. They are
percent-encoded in `src/game/config/AssetKeys.ts` (e.g. `Outdoor%20decoration`),
and the on-disk folder names are case-sensitive (`Cute_Fantasy_Free`), which
matters when deploying to a case-sensitive server.

---

## Asset Pack 7 - INTERIOR ART (Phase 2, Milestone 0 — COMMITTED)

**The project owner has confirmed the redistribution rights for the three sheets
the game loads.** They are committed so a fresh clone renders the real room
instead of the placeholder. Everything else in the folder (`insp*`, `work2.png`,
`Interior1.tmx`) is unverified reference material, is not used by the game, and
stays gitignored/local-only.

**Status here:** the three sheets are loaded by the game and kept. The owner states the rights are confirmed, but the
creator and the terms are not recorded in this repository, so this document cannot confirm them (see Summary).

Location: `public/assets/interior/`

| File | Size | Used for | Notes |
|------|------|----------|-------|
| `work3.png` | 288×64 | Walls, floor, door, desk-top items | Regular 16px grid. Floor and brick wall tile in 32×32 blocks; door is 32×64. **Committed.** |
| `work4.png` | 675×672 | Bookshelves, windows, tables, chair, rugs, beds, doors | Irregular sprite sizes on a 16px-aligned layout. Transparent background. **Committed.** |
| `work.png` | 1774×887 | Computers on desks, monitors, books, notebooks | **Opaque near-black ground** (RGB 1,0,0) and much higher resolution than the rest. Keyed and area-averaged down at load time (`maps/sprite-prep.ts`). **Committed.** |
| `work2.png` | 224×432 | Not yet used | Identical bytes to the earlier `Interior.png`; different from the Farm RPG pack's `Interior.png`. Local-only, gitignored. |
| `insp1.png`, `insp2.png`, `insp3.jpg` | — | Visual reference only | Never loaded by the game. Local-only, gitignored. |
| `Interior1.tmx` | — | Not used | References `walls_floor.png` and `Doors_windows_animation.png`, which are not in the repo. No Tiled pipeline in this project. Local-only, gitignored. |

Slice rectangles for each sprite are in `src/game/maps/interior-slices.ts`.

### How the game uses them

- Loaded **lazily** by `InteriorScene.preload`, never by `BootScene`.
- The three sheets ship in the repo, so a clone loads the real art. If they are
  ever missing (deleted, renamed, or none of the loaders succeed), the house
  still opens: the room is drawn as a **placeholder** (floor, wall and coloured
  furniture blocks sized by the real layout), so the player can walk, use the
  computer and the notebook instead of dropping back to town. Editing is
  disabled in that mode because the furniture catalogue shows these sheets.
- `work.png` sprites (computer desk, notebook, book stack) are cropped, keyed
  and area-averaged at runtime; no derived image is written to disk. The
  computer is always 48px wide.
- `.gitignore` ignores `public/assets/interior/*` but re-includes the three
  runtime sheets, so the unverified reference files cannot be committed by
  accident.
- They are inside `public/`, so `npm run build` copies them into `dist/`.
- If the committed sheets are ever replaced with different art, update this
  section with the new source and terms in the same commit.

### Milestone 0 visual test

Run `npm run dev` and open `/interior-test.html`. The page is a separate Vite
entry and is not part of the production build.

---

## Asset Pack 8 — PLAYER CHARACTER SHEETS (Phase 5)

**Provenance is unverified.** These six sheets were supplied by the project owner as chat attachments
(November 2026); nothing in the files states a creator or licence. Treat them like Pack 1: local/private use
only until the owner confirms terms, and do not assume they may be redistributed with a public repository.

**Status here:** all six are loaded by the game and kept, and the repository is public. Their provenance is still
unknown, so they are **not cleared** (see Summary).

| File | Look (id) | Notes |
|------|-----------|-------|
| `red-cap.png` | Red cap (`red-cap`) | — |
| `green-hair.png` | Green hair (`green-hair`) | — |
| `green-beanie.png` | Green beanie (`green-beanie`) | — |
| `pink-cap.png` | Pink cap (`pink-cap`) | — |
| `brown-hair.png` | Brown hair (`brown-hair`) | — |
| `violet-hair.png` | Violet hair (`violet-hair`) | Source sheet is 512×512 (2× cells) and its rows are up/left/right/down |

Location: `public/assets/characters/tiny-cast/`. Each file is the same **144×256, 3 columns × 4 rows of
48×64 frames** grid as the traveller (rows down/left/right/up, columns left-step/stand/right-step), because
`BootScene` and the animation keys assume that grid.

### How they were made

The attachments arrived as 4 columns × 4 rows on an opaque white background (the chat re-encode dropped the
alpha). They were converted once with Pillow, not at runtime:

- background keyed from the cell edges, with one ring of near-white edge pixels removed to avoid a halo;
- columns 0, 1 and 3 kept (column 0 and 2 are the same standing pose, 1 and 3 are the two steps);
- artwork scaled to 47 px tall — the traveller's height — and bottom-aligned 2 px above the cell bottom;
- `violet-hair`'s rows remapped, since its sheet runs up/left/right/down instead of down/left/right/up.

The originals were lossy WebP, so the converted sprites are slightly softer than the hand-drawn traveller.
Re-run the conversion from higher-quality PNG originals if the owner has them.

### How the game uses them

They are the account picker's looks (`SHEET_LOOKS` in `src/game/systems/avatars.ts`). A look whose file is
missing is not offered, and players drawn with it fall back to the traveller; the six recoloured traveller
looks stay as that fallback. Adding a character is one registry entry plus its PNG.

## Asset Pack 9 - SOUND (audio polish)

Every sound in WebTown is **original work, synthesised in code** at runtime from filtered noise and simple tones
(`src/audio/synth.ts`). No audio file was downloaded, recorded from elsewhere, or derived from anyone else's work.

| Sound | Made by | Source | Licence | Attribution |
|---|---|---|---|---|
| Footsteps on grass, the road and wooden floors (4 variants each) | WebTown project (code) | `footstep()` | Project-owned original; free to use and redistribute with WebTown | None required |
| Door opening (latch and creak), door closing (thud and latch) | WebTown project (code) | `doorOpen()`, `doorClose()` | Project-owned original | None |
| Computer on (fan and two-note chime), computer off, key clicks (4 variants) | WebTown project (code) | `computerOn()`, `computerOff()`, `keyClick()` | Project-owned original | None |
| Page turn, pencil strokes (3 variants), book closing | WebTown project (code) | `pageTurn()`, `pencil()`, `bookClose()` | Project-owned original | None |
| Ambience: wind loop, cricket loop, bird chirps (3 variants) | WebTown project (code) | `windLoop()`, `cricketLoop()`, `birdChirp()` | Project-owned original | None |

Nothing is shipped as a file: the sounds are generated in the browser after the first click or key press, so the
repository and `dist/` contain no audio assets. Adding recorded sounds later needs an entry here with a verified
licence (CC0 preferred), as for every other asset.

## Removed files (asset cleanup, November 2026)

Files that no loader asks for were moved out of the repository. **Nothing was deleted from disk and Git history
was not rewritten**, so every file below is still in the history of this public repository. The copies are in
`C:\it-was-him\WebTown\_removed-assets\` (outside the repository, same folder structure under `public\assets\`).
To use one again, copy it back into `public/assets/` and add it to `AssetKeys.ts`.

| What | Files | Notes |
|------|------:|-------|
| Sunnyside World download: 9 zips, 1 `.psd`, `leaves_hit (1).gif` and 11 macOS `__MACOSX` files, all in `tilesets/` | 22 | Never used and never documented. No licence file in the zips; source and terms not recorded |
| `WaterNPCs.zip` | 1 | Never used. Licence unknown |
| `pixel_16_woods v2 free/` | 1 | Never used. Source and terms not recorded |
| `halloween pumpkins/pumpkins.aseprite` | 1 | Editor source file |
| PIXELJAD: terrain sets 1-5, curve sets, thank-you card | 8 | Unused tiles of a pack we keep |
| Market Props: 34 unused 16x16 props, all 62 x4 copies, `spritesheet.json`, `spritesheet.png`, `spritesheet_x4.png` | 99 | Unused files of a pack we keep |
| Cute Fantasy: enemies, player, tiles, 3 decor sheets | 15 | Unused files of a pack we keep |
| Farm RPG: everything except `Maple Tree.png` | 14 | Unused files of a pack we keep |
| `pumpkins-no-outline.png` | 1 | Unused file of a pack we keep |

Total: 162 files (14.9 MB). Also no longer tracked by Git, but still on the owner's disk and ignored:
`inspiration-art/` (8 reference images, untracked in December 2026: they had been committed again despite the
ignore rule), `game-ui/` (2 screenshots used as visual references for the startup menu; third-party UI, no recorded
licence; untracked in December 2026) and `clone-check-*.png` (2 screenshots). The game loads none of them. They
remain in Git history.

Files that exist only on the owner's machine and are not tracked: `public/assets/cozy-footsteps.zip` (its licence
forbids redistribution), `public/assets/interior/Interior1.tmx`, `insp1.png`, `insp2.png`, `insp3.jpg` and
`work2.png`. They are not on the production allowlist, so a build leaves them out.

## Production build safeguard

`npm run build` does **not** copy `public/` wholesale. The plugin in `scripts/vite-production-assets.mjs` copies
only the files on the allowlist in `src/build/production-assets.ts` (the 78 loaded images, the two sandbox pages
and the four licence texts), then checks the finished `dist/`:

- the build **fails** if an allowlisted file is missing, if any file is neither bundler output nor on the
  allowlist, or if a file has a source or archive extension (`.zip`, `.7z`, `.rar`, `.psd`, `.aseprite`, `.tmx`,
  `.xcf`, `.kra`, `.blend` and similar);
- files in `public/` that are not on the allowlist are left out and listed in a build warning, so a local-only file
  cannot reach production by accident;
- nothing is deleted from `dist/` or from `public/` silently.

`src/build/production-assets.test.ts` checks that the allowlist is exactly the files the game loads and that
every one of them exists. Adding an asset means loading it through `AssetKeys.ts` (or `SHEET_LOOKS`); it then
joins the allowlist by itself.