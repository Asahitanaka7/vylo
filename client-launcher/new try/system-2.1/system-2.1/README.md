# VYLO Client

VYLO Client is an open-source fork of [System Client](https://github.com/daduncs/system), a Fabric client mod focused primarily on Crystal PvP. This fork is maintained by **VYLO Company**, with **@asahitanaka** as its project lead.

## License and attribution

This project is distributed under the GNU General Public License v3.0 or later; see [LICENSE](LICENSE). Copyright and license notices for the upstream work are retained. VYLO-authored changes to this fork are © 2026 VYLO Company and their respective contributors, and are distributed under the same license.

The upstream project credits DLindustries and its contributors, including yog1s. VYLO Client does not claim ownership of the upstream work. Some bundled fonts, textures, sounds, or other assets may have separate terms; check their individual notices before reuse.

## VYLO interface

VYLO opens with its own wide-panel interface, using horizontal category navigation and a two-column module layout instead of the upstream side-rail design. Its default appearance is neutral, translucent glass with monochrome highlights; the earlier color themes remain selectable using the compact dot selector in the **Themes** module. The interface scales to the available Minecraft screen area and respects **Gui Size**. The mod does not resize Minecraft's outer game window. The earlier interfaces remain available in the **Ui** setting.

The **Keystrokes** HUD module displays W/A/S/D, LMB/RMB and total clicks per second, without individual key backgrounds. Like the other HUD modules, enable it in the Render category and reposition it while Minecraft chat is open.

## Zoomify

Zoomify is bundled for Minecraft 1.21.11, along with its required YACL and Fabric Language Kotlin libraries. Open the **Zoomify** entry in the Render category and right-click it to open Zoomify's complete settings screen. Its zoom key is **C** by default and can also be rebound in Minecraft's Controls settings. Zoomify is licensed under LGPL-3.0-or-later; its license and upstream metadata are retained in the nested mod JAR.

## Mods menu

VYLO ships its own mod list instead of requiring [Mod Menu](https://github.com/TerraformersMC/ModMenu). It reads installed mods through FabricLoader, filters them with the search box and the library toggle, shows icons, badges, links, license and credits, and opens a mod's config screen when that mod ships one.

The menu opens from the **Mods** button on the title screen (between Realms and Options) or from the **Mods** module in the Client category (default keybind: Right Alt, changeable in the module list).

### Credit

The loading, search, filtering, details and config-screen resolution logic in `com.vylo.client.gui.modmenu` is derived from **Mod Menu by TerraformersMC** (https://github.com/TerraformersMC/ModMenu), which is licensed under the MIT License. The interface itself is VYLO's own rendering.

## Build

The project uses Java 21, Gradle, Fabric Loom, and Fabric API. From the project directory:

```powershell
.\gradlew.bat genSources
.\gradlew.bat build
```

The built mod JAR is copied to the `out` directory.

## Contributing

Contributions to VYLO Client should preserve applicable upstream notices and be compatible with the GNU GPL v3.0 or later.
