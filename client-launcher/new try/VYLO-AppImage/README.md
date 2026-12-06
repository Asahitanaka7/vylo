<p align="center">
  <img src="apps/tauri/src-tauri/icons/vlyo/512x512.png" width="112" alt="VYLO logo" />
</p>

<h1 align="center">VYLO</h1>

<p align="center">
  <strong>A customized Minecraft launcher based on the Refract project.</strong>
</p>

VYLO is a modified version of the Refract Minecraft Launcher. It retains the
existing Tauri, Rust, and React application while applying VYLO branding and
Linux-specific packaging changes. See [UPSTREAM-CREDITS.md](UPSTREAM-CREDITS.md)
and the [GPL-3.0 license](LICENSE).

## Linux AppImage

The GitHub Actions workflow builds an x86_64 AppImage on Ubuntu 22.04. A
successful run uploads `VYLO.AppImage` as the `VYLO-Linux-<commit>` workflow
artifact. To start a manual build, open **Actions → VYLO Linux → Run workflow**
in the VYLO repository. The artifact is only available after the workflow has
successfully completed.

Only `vlyo-linux.yml` runs automatically on a push to `main`; all other
workflows are manual-only. The build uploads a GitHub Actions artifact only.
It does not publish a GitHub Release or deploy the application.

No AppImage has been produced or launch-verified in this working copy. Linux
Mint compatibility is not certified; see
[VYLO Linux notes](apps/tauri/VYLO-LINUX.md) for runtime requirements and
limitations.

When an artifact is available:

```sh
chmod +x VYLO.AppImage
./VYLO.AppImage
```

The AppImage is built from this repository's source. Vite source maps are
disabled, and the AppImage staging step includes only the compiled application
artifact, not the repository or development tools.

## Project layout

- `apps/renderer` - React launcher interface
- `apps/tauri` - Tauri desktop shell and Rust backend
- `packages/core` - shared launcher logic
- `packages/plugin-api` - public plugin API
- `locales` - user-interface translations
- `docs` - project documentation

## License and attribution

VYLO is distributed under the GNU GPL version 3. The upstream Refract project
and its credits are documented in [UPSTREAM-CREDITS.md](UPSTREAM-CREDITS.md).
Existing source-file notices and third-party licenses remain part of this
source tree.
