# VYLO Linux AppImage

The `VYLO Linux` GitHub Actions workflow builds the existing Tauri/Rust
application and renderer on Ubuntu 22.04, verifies the AppImage contents and
launches it under Xvfb. It uploads only `VYLO.AppImage` (30-day artifact
retention), with version, commit, file size, and SHA-256 recorded in the run
summary. It does not build or publish DEB/RPM/Windows/macOS packages or use
Refract release binaries.

The AppImage contains the compiled application and bundled renderer, not the
repository or development environment. Vite source maps are explicitly
disabled. Compiled frontend JavaScript can still be inspected or reverse
engineered.

## Linux Mint runtime requirements

The build baseline is Ubuntu 22.04 to target its older glibc ABI. Tauri's Linux
WebView uses WebKitGTK 4.1 and GTK 3; the AppImage does not make those desktop
system libraries universally portable. The target system needs compatible
WebKitGTK 4.1 and GTK 3 runtime libraries. Tray support may also require the
distribution's Ayatana AppIndicator runtime. AppImage's normal mount mode
requires FUSE 2; if unavailable, use its extraction mode below.
Secure Microsoft-token storage also depends on a Secret Service-compatible
desktop keyring being available in the user's D-Bus session.

The Ubuntu CI smoke test is not a Linux Mint desktop certification. Mint 21.x
and 22.x compatibility must be confirmed on each target release, especially
that its WebKitGTK 4.1 runtime is available. Do not treat this build as
universally compatible with all Linux distributions.

## Run and remove

No root access, Node.js, pnpm, Rust, source folder, or development server is
needed to launch the AppImage:

```sh
chmod +x VYLO.AppImage
./VYLO.AppImage
```

If FUSE 2 is unavailable:

```sh
APPIMAGE_EXTRACT_AND_RUN=1 ./VYLO.AppImage
```

On first launch, VYLO registers a per-user desktop menu entry and icon under
the XDG data directory. Keep the AppImage at that path; launching it from a new
path refreshes the entry. To remove the AppImage and its menu integration:

```sh
data_home="${XDG_DATA_HOME:-$HOME/.local/share}"
rm -f "$data_home/applications/com.vlyo.launcher.desktop"
rm -f "$data_home/icons/hicolor/256x256/apps/com.vlyo.launcher.png"
```

Removing the AppImage does not delete launcher settings or game data, normally
stored in `~/.config/Refract`. Updates are manual; VYLO displays its installed
version and does not contact the Refract updater.

CI checks the AppImage executable, VYLO desktop metadata and icon, absence of
source maps/repository/development files, native-window startup without a
development server, and first-run menu integration. A real Mint desktop is
still needed to verify desktop-menu behavior, settings across relaunches,
Microsoft authentication, Java detection, Minecraft installation and launch,
and mod-loader behavior.
