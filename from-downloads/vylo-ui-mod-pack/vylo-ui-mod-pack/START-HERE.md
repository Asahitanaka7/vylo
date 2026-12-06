# VYLO UI mod pack — start here

Inside this zip: **Tiles** title screen, **Lavender Night** theme (plus Sunset), **Mods menu**, **Pause menu**, all with Product Sans.

## What's in the folders

| Folder / file | What it is |
|---|---|
| `VYLO-UI-SPEC.md` | The full design: every size, color, font and animation for each screen |
| `screenshots/` | 18 pictures (1920×1080) of every screen in both themes |
| `mod-files/src/main/java/com/vylo/client/gui/vylo/` | Java code to drop into the mod (checked to compile against VYLO Client 4.0.1) |
| `mod-files/src/main/resources/assets/system/textures/gui/vylo/` | Backdrop pictures for both themes + 47 white icons (64×64 PNG) |
| `vylo-theme-colors.json` | Both themes' colors as ARGB, same as the Java code |
| `web-reference/` | The web design code, only for your AI to look at (not for the mod) |

## Java files

- `VyloPalette` — all colors for Sunset and Lavender Night.
- `VyloThemes` — `VyloThemes.apply("lavender")` / `apply("sunset")` writes the colors into the mod's existing `Theme` class, so all current menus switch too.
- `VyloUiSettings` — saves the chosen theme and title layout to `config/vylo-ui.properties`.
- `VyloTitleLayout` — Split / Centered / Tiles.
- `TilesMenu` — the Tiles screen logic: ← → move, 1–5 jump, Enter opens, hover focuses, click opens, tile sizes and the grow animation.

These are helpers only. The actual screen drawing (VYLOTitleScreen, ModMenuScreen, the new pause screen) still has to be written by your AI inside the mod, using the spec and pictures.

## Steps

1. Copy `mod-files/src/main/` into your mod project's `src/main/` (merge folders).
2. At client start add:
   ```java
   VyloUiSettings.init(FabricLoader.getInstance().getConfigDir());
   VyloThemes.apply(VyloUiSettings.get().theme());
   ```
3. Give your AI `VYLO-UI-SPEC.md` + the `screenshots/` folder and paste the prompt at the top of the spec.
4. Build the mod with Gradle (`./gradlew build`) and test in game.

## Prompt for your AI (short version)

> Use the Java classes in `com.vylo.client.gui.vylo` and the textures in `assets/system/textures/gui/vylo/`.
> Rebuild `VYLOTitleScreen` with a "Title layout" setting (Split / Centered / Tiles — Tiles uses `TilesMenu`),
> restyle `ModMenuScreen`, and add `VYLOPauseScreen` replacing the vanilla pause screen via a mixin.
> Add a theme picker (Sunset / Lavender Night) that calls `VyloUiSettings.get().setTheme(...)`.
> Match `VYLO-UI-SPEC.md` and the pictures in `screenshots/` exactly. Use Product Sans for every text.
> Keep all existing mod logic, modules and keybinds working.

Example content (world "Cherry Base", servers, coin count, cosmetics, song) is placeholder — swap in real data.
