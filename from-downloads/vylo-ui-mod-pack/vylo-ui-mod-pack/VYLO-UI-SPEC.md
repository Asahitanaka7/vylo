# VYLO Client 4.0.1 — New UI Spec (mod pack)

Screens in this pack: **Tiles** title screen, **Lavender Night** theme (plus Sunset), **Mods menu**, **Pause menu**. Split and Centered title layouts are included as extras.
All pictures are in `screenshots/`. Ready Java helpers and textures are in `mod-files/` (see START-HERE.md).

---

## Prompt to paste into your mod's AI

> Redesign the VYLO Client GUI to match the attached screenshots and this spec exactly.
> Only change rendering/layout code — keep all existing logic, modules, configs and keybinds working.
> Classes to restyle: `gui/title/VYLOTitleScreen`, `gui/title/MenuBackdrop`, `gui/title/MenuIcons`,
> `gui/modmenu/ModMenuScreen`, the vanilla pause screen (`GameMenuScreen` — add a mixin that swaps it for a new `VYLOPauseScreen`), `gui/muon/MuonGui`, `gui/muon/SettingsPanel`, `gui/muon/CategoryNode`,
> `gui/muon/ModuleNode`, `gui/muon/parts/*` (Toggle, Slider, Cycle, Keybind, Swatch), `gui/Theme` and
> `gui/theming/Themes` (add two themes, "Sunset" (default) and "Lavender Night", selectable in the Themes module;
> every color must come from the active theme so switching is instant). Add a "Title layout" setting with
> three options, "Split" (default), "Centered" and "Tiles", and draw `VYLOTitleScreen` according to it.
> Use the existing shaders in `assets/system/shaders/core` (`rectangle`, `blur`, `glass`, `border`) for
> rounded rects, backdrop blur and gradient borders. Use Product Sans (`product_sans_regular.ttf`) for ALL text.
> All sizes below are for a 1920×1080 window — scale them by `windowWidth / 1920`.
> Every color is given as Java ARGB int.

---

## 1a. Colors — theme "Sunset" (default)

| Token | Use | Hex | Java ARGB |
|---|---|---|---|
| background | Base / deepest layer | #080408 | `0xFF080408` |
| card | Card fill | #110B12 | `0x99110B12` (60% alpha) |
| muted | Inputs, slider track, off toggle | #19141B | `0xFF19141B` |
| accent | Hover / selected fill | #261B28 | `0xFF261B28` |
| glass | Floating panels (with blur) | #0D070D | `0x9E0D070D` (62%) |
| glass-strong | Big menu panel (with blur) | #0A060B | `0xDB0A060B` (86%) |
| border | All hairlines, 1px | #FFFFFF | `0x1AFFFFFF` (10%) |
| text | Main text | #F9F4F0 | `0xFFF9F4F0` |
| text-muted | Secondary text, icons | #A49BA6 | `0xFFA49BA6` |
| brand-1 (orange) | Brand gradient start | #FEA247 | `0xFFFEA247` |
| brand-2 (pink) | Brand gradient middle / primary | #FC5884 | `0xFFFC5884` |
| brand-3 (violet) | Brand gradient end | #A661E8 | `0xFFA661E8` |
| success | Online, "Enabled", ping | #56D57B | `0xFF56D57B` |
| gold | Coins | #F7C243 | `0xFFF7C243` |

Gradients (both themes):
- **Brand** (logo text, eyebrows, active borders): brand-1 0% → brand-2 55% → brand-3 100%, angle 95°.
- **CTA** (main buttons, on toggles, slider fill): brand-1 → brand-2, angle 100°.
- **Glow** under CTA buttons: brand-2 at 65% alpha (Sunset) / brand-1 at 75% (Lavender), blur 40px, offset y +10px, spread −10px.

## 1b. Colors — theme "Lavender Night"

Same token names, different values. Gradients use the same recipe (brand-1 → brand-2 → brand-3), so they turn purple automatically.

| Token | Hex | Java ARGB |
|---|---|---|
| background | #0B0816 | `0xFF0B0816` |
| card | #140F26 | `0x99140F26` (60%) |
| muted | #1A1433 | `0xFF1A1433` |
| accent | #2E2457 | `0xFF2E2457` |
| glass | #110C22 | `0x99110C22` (60%) |
| glass-strong | #0F0B1F | `0xDB0F0B1F` (86%) |
| border | #E5DAFF | `0x1FE5DAFF` (12%) |
| text | #F5F3FF | `0xFFF5F3FF` |
| text-muted | #B7AED6 | `0xFFB7AED6` |
| brand-1 (violet) | #8B5CF6 | `0xFF8B5CF6` |
| brand-2 (orchid) | #C084FC | `0xFFC084FC` |
| brand-3 (light pink) | #F0ABFC | `0xFFF0ABFC` |
| success | #56D57B | `0xFF56D57B` |
| gold | #F7C243 | `0xFFF7C243` |

- Glow under CTA buttons uses brand-1 at 75% alpha.
- Backdrop: night version of the panorama (purple sky, stars, square lilac moon). Cross-fade 700ms when the theme changes.

## 2. Type

**One font for everything: Product Sans.** No other font anywhere — headings, body, buttons, numbers, key chips, version text.
The mod already has the files in `assets/system/font/`: `product_sans_regular.ttf`, `product_sans_medium.ttf`, `product_sans_bold.ttf`.
Note: `muon_regular.ttf` and `muon_medium.ttf` (used by `MuonFont`) are byte-identical copies of Product Sans Regular / Medium, so MuonFont already draws Product Sans. Add a bold page that loads `font/product_sans_bold.ttf` for the bold styles below.
Where the guide says "mono", use Product Sans too and right-align numbers so they don't jump.

| Style | Font | Size (px @1080p) | Notes |
|---|---|---|---|
| Hero ("Play VYLO") | product_sans_bold | 88 | line height 0.95, "VYLO" uses brand gradient |
| Screen title ("All mods") | product_sans_bold | 36 | |
| Card title | product_sans_medium | 16 | |
| Body | product_sans_regular | 14–18 | text-muted color |
| Eyebrow ("MINECRAFT 1.21.11 · FABRIC") | product_sans_medium | 11–12 | UPPERCASE, letter spacing 0.24em |
| Numbers (ping, %, version, keys) | product_sans_regular | 11–12 | right-aligned |

## 3. Shapes and spacing

- Corner radius: buttons XL 16px, cards 16px, big panel 28px, inputs 10px, toggles fully round.
- Borders: always 1px, `border` color. Selected card = 1px **brand gradient** border.
- Spacing scale: 4, 8, 12, 16, 20, 24, 28, 40, 64.
- Screen padding: 40px left/right on the title screen, 32px around the mods panel.

## 4. Motion

- Easing everywhere: ease-out-cubic `(0.22, 1, 0.36, 1)`.
- Screen open: each block fades in + slides up 14px, 700ms, staggered 60ms (hero → buttons → cards).
- Hover: buttons and cards move up 1–4px and lighten to `accent`, 200ms.
- Press: scale 0.98.
- Toggle: knob slides 300ms, track cross-fades from `muted` to CTA gradient.
- Backdrop panorama: slow drift (scale 1.0 → 1.06, 18s loop).
- "Online" dot and keybind "Press a key…" pulse opacity 1 → 0.45, 2s loop.

## 5. Title screen (`VYLOTitleScreen` + `MenuBackdrop`) — Layout A "Split"

Layers back to front:
1. Panorama, scaled 110%, 90% opacity.
2. Left-to-right dark scrim: background at 92% → 55% (45% across) → 25%.
3. Three soft color blobs (blur ~150px): brand-1 25% at left-middle, brand-3 30% top-right, brand-2 20% bottom-center.
4. Bottom fade to background (lower third).
5. Light film grain, 7% opacity.

Top bar (y = 28px):
- Left: butterfly icon 32px + "VYLO" (18px, letter spacing 0.12em) + version chip `v4.0.1` (mono 10px, 1px border, radius 6).
- Center: glass pill tabs — Home (selected = `accent` fill), Mods, Cosmetics, Store.
- Right: coin chip (gold icon + "1,240"), account chip (32px gradient avatar, name, green "Online"), Options icon button, Quit icon button. All 44px tall, glass, radius 12.

Left column (x = 64px, vertically centered):
- Eyebrow "MINECRAFT 1.21.11 · FABRIC" in brand gradient.
- "Play **VYLO**" hero.
- Subtitle "Smooth frames, clean HUDs and your mods in one place." (18px, text-muted).
- Buttons, width 448px, gap 12px:
  - **Singleplayer** — 64px tall, CTA gradient + glow, arrow on the right that slides 4px on hover.
  - **Multiplayer** — 64px, glass.
  - Row of three 56px glass buttons: Mods (brand-1 icon), Wardrobe (brand-2 icon), Store (brand-3 icon).
- "Last played" card: globe tile, server name, green ping, small CTA "Join" button.

Right column: "WHAT'S NEW" label, then announcement cards (max width 384px, glass, radius 16, padding 20). First card has the gradient border. Each card: eyebrow `01 — UPDATE`, title 20px, body, brand-2 "Read more ›".

Bottom bar (y = bottom − 24px): left mono build string, center glass status pill (icon, "Ready", Sodium · Iris · Lithium), right "Not affiliated with Mojang or Microsoft."

## 5b. Title screen — Layout B "Centered"

Same backdrop, top bar and bottom text as Layout A. No status pill in the bottom bar (the dock replaces it).

Center column (horizontally centered, vertically centered in the area above the dock):
- Butterfly icon 112px, floating 6px up/down (5s loop), soft brand-2 glow behind it (35% alpha, blur ~64px, 1.5× size).
- Eyebrow "MINECRAFT 1.21.11 · FABRIC" in text-muted, 24px below the icon.
- "VYLO" wordmark: 96px, **light** weight, letter spacing 0.3em, brand gradient.
- Same button stack as Layout A, width 460px, 40px below the wordmark.

Bottom row (80px above the window bottom, aligned on their bottom edges):
- Left: "Last played" card, width 380px.
- Center: **dock** — glass pill, padding 12×10. Six 48px icon buttons (Home, Wardrobe, Profile | Options, Sound, More), radius 16.
  Active button = CTA gradient + glow + white icon. In the middle: a 76px round `glass-strong` button with a gradient border and the 40px
  butterfly, raised so it sticks out ~32px above the dock. Hover: scale 1.05.
- Right: the first news card (gradient border), width 380px.

## 5c. Title screen — Layout C "Tiles" (console style, keyboard first)

Idea: one row of five big tiles. Only one is "focused"; the big text above the tiles always explains the focused tile and gives its main action. Very few things on screen at once.

Same backdrop and top bar as Layout A. Bottom bar: version text left, disclaimer right, **key hints in the center** (no status pill).

**Tile row** — 64px from the left/right edges, bottom edge 104px above the window bottom, gap 16, height 260, radius 24, padding 24.
- Tiles in order (keys 1–5): Singleplayer (pickaxe, brand-1), Multiplayer (people, brand-2), Mods (boxes, brand-3), Wardrobe (shirt, brand-2), Store (bag, brand-1).
- Width: share the row. Focused tile gets 1.7 parts, others 1 part each. Animate width 300ms ease-out.
- Normal tile: `glass`, 80% opacity. Top-left 48px `muted` icon tile with the colored icon; top-right 28px mono number chip; bottom: label 20px bold + one-line hint in text-muted ("Cherry Base", "3 favourites", "42 running", "Sakura cape", "1,240 coins").
- Focused tile: `glass-strong`, gradient border, CTA glow, moved 12px up. Icon tile grows to 64px with CTA gradient fill and white icon. Label grows to 32px. Extra line: "Press [Enter] or click to open" in brand-2. A blurred brand-gradient blob (25% opacity) in its top-right corner.

**Detail block** — top-left, x 64, y 190, width 760. Re-plays the fade-up animation every time focus changes.
- Eyebrow "03 / 05 · MODS" in brand gradient.
- Title 72px bold, one key word in brand gradient. Line under it 18px text-muted.
- A row of 40px glass chips with small info, then two 64px buttons (CTA + glass).
- Content per tile:
  - Singleplayer: "Continue **Cherry Base**" · "Survival · Day 142 · last played 2 hours ago" · chips 38h played, Hard · Continue / All worlds.
  - Multiplayer: "Jump back **in**" · 3 server chips with green ping · Join play.vylo.gg / Server list.
  - Mods: "**42** mods running" · chips with green dot for each enabled HUD · Open mods (opens mods menu) / Presets.
  - Wardrobe: "Your **look**" · equipped cosmetics chips · Open wardrobe.
  - Store: "New: **Aurora wings**" · coins chip (gold) + price chip · Open store / Buy coins.

**News** — top-right, width 380, y 190: "WHAT'S NEW" label + first news card with gradient border.

**Controls** — Left/Right arrows move focus (wraps around), keys 1–5 jump, Enter opens, mouse hover focuses, click on a focused tile opens it.
Key hint chips: 24px glass, radius 6, mono 11px.

## 6. Mods menu (`ModMenuScreen` / `MuonGui`)

- Game world behind is blurred and darkened (background at 55% over a blurred panorama).
- One centered `glass-strong` panel, max 1320×820px, radius 28px, 3 columns:

**Sidebar (240px)** — logo, search box (radius 12, `muted` fill), "CATEGORIES" eyebrow, list: All, HUD, Visual, Utility, Client with counts on the right. Selected row: `accent` fill + 3px CTA gradient bar on the left + brand-2 icon. Bottom: "Profile" card showing "9 of 13 mods on".

**Grid (flexible)** — eyebrow "VYLO MODS" (gradient), title 36px, filter segmented control (All / Enabled / Disabled) on the right. 3-column grid of mod cards, gap 12px:
- Card: radius 16, `card` fill, padding 16.
- Icon tile 44px radius 12: **on** = CTA gradient + glow + white icon, **off** = `muted` + grey icon.
- Toggle top-right, name, one-line description, category eyebrow (9px).
- Selected card: `accent` fill + gradient border.
- Footer: "← Back to title" and "Right Shift opens this menu in-game".

**Settings panel (340px)** — 48px gradient icon tile, mod name, green "Enabled"/grey "Disabled", master toggle; description; divider; then settings stacked with 24px gaps:
- **Slider**: label left, mono value right; 6px track `muted`, CTA gradient fill, 16px white knob with 2px brand-2 ring + glow.
- **Cycle / mode**: segmented control, selected segment = `accent` fill.
- **Swatch**: 28px circles; selected = 2px white ring + scale 1.1; others 70% opacity.
- **Toggle**: 44×24 track, 16px knob.
- **Keybind**: mono chip; while listening, brand-2 border + "Press a key…" pulsing; Esc clears to "None".
- Bottom: Reset (glass) and Save (CTA), 50/50 split.

## 6b. Pause menu (new `VYLOPauseScreen`, replaces vanilla `GameMenuScreen`)

Background: the live game, blurred (use `blur` shader) and darkened with background at 55%, plus the color blobs.

Top bar: logo left; centered glass pill "⏸ Game paused · Esc to resume" (pause icon in brand-2).

Three columns, vertically centered: left 340px · center 520px · right 360px, gap 40px.

**Center (`glass-strong`, radius 28, padding 32):**
- Eyebrow "PAUSED · <server address>" in brand gradient; title "Game paused" 48px bold.
- "Back to game" — full-width 64px CTA button with play icon, centered text.
- 2×3 grid of 56px glass buttons, gap 12: Advancements, Statistics, Options, **Mods** (brand-2 icon, opens the mods menu), Open to LAN, Feedback.
- 1px divider (24px margin), then a full-width 56px glass "Disconnect" button with **destructive red** text `0xFFE5484D`.

**Left — player card (glass, radius 16, padding 20):**
- 48px gradient avatar tile, name, "Survival · Overworld".
- Three mono boxes for X / Y / Z (muted fill, radius 8).
- Rows: Biome, Facing, FPS (FPS value in success green). Icons 16px text-muted, value right-aligned mono.

**Right — three stacked glass cards (gap 16):**
1. **Session**: Ping (green), Players "128 / 500", Played "1h 24m".
2. **Quick toggles**: header + "All mods" link in brand-2; 4 rows with a Toggle each (Keystrokes, Zoom, Music HUD, Watermark). Off rows use text-muted.
3. **Now playing** (only if Music HUD is on): 56px gradient art tile, song + artist, 4px progress bar with CTA fill, pause/next ghost icon buttons.

Motion: the three columns fade-up with 0 / 60 / 120–200ms stagger.

## 7. Components quick reference

| Component | Size | Off / normal | On / active |
|---|---|---|---|
| Toggle | 44×24, knob 16 | `muted` track, 1px border, knob 70% white at x=3 | CTA gradient + glow, knob white at x=22 |
| CTA button | h 64 / 56 / 44 / 36 | CTA gradient, white text, glow | hover: brightness +10%, up 2px |
| Glass button | same heights | `glass` + border | hover: `accent` fill, border 20% white |
| Icon button | 44×44 radius 12 | glass, muted icon | hover: white icon |
| Card | radius 16, pad 16–20 | `card` + border | selected: `accent` + gradient border |

## 8. Picture list (`screenshots/` folder, all 1920×1080)

| File | Shows |
|---|---|
| tiles-sunset-1-singleplayer.png … tiles-sunset-5-store.png | Tiles title screen, Sunset, each tile focused (keys 1–5) |
| tiles-lavender-night-1-singleplayer.png … -5-store.png | Same in Lavender Night |
| mods-sunset.png / mods-lavender-night.png | Mods menu in each theme |
| pause-sunset.png / pause-lavender-night.png | Pause menu in each theme |
| extra-home-split-*.png / extra-home-centered-*.png | The other two title layouts |

## 9. Textures in `mod-files/.../assets/system/textures/gui/vylo/`

| File | Use |
|---|---|
| backdrop_sunset.png / backdrop_lavender.png (1920×1088) | Title + pause backdrop per theme; scale to cover, 700ms cross-fade on theme change, slow 18s drift/zoom |
| icons/*.png (64×64, white on transparent) | All icons on the 4 screens (e.g. pickaxe, users, boxes, shirt, shopping_bag, play, settings2, log_out). Tint with the theme color when drawing |
