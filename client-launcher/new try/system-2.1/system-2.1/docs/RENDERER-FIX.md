# Fabric renderer crash — root cause and fix

## Symptom

```
java.lang.UnsupportedOperationException: Attempted to retrieve active rendering plug-in before one was registered.
    at net.fabricmc.fabric.impl.renderer.RendererManager.getRenderer(RendererManager.java:29)
    at net.fabricmc.fabric.api.renderer.v1.Renderer.get(Renderer.java:72)
    at net.fabricmc.fabric.api.renderer.v1.render.FabricBlockModelRenderer.render(FabricBlockModelRenderer.java:68)
    at net.minecraft.class_11681.handler$zmb000$fabric-renderer-api-v1$beforeRenderMovingBlocks(...)
```

The crash happens on the first *moving block* (piston) render, not at startup, which is
why the session survived ~12 minutes before dying.

## Root cause

The problem is not in VYLO's code. It is a pairing of two Fabric mods:

1. Fabric API 0.141.x ships `fabric-renderer-api-v1` 8.0.3, which adds the
   `beforeRenderMovingBlocks` hook. That hook calls
   `FabricBlockModelRenderer.render(...)`, which unconditionally calls
   `Renderer.get()`.
2. `Renderer.get()` is backed by `net.fabricmc.fabric.impl.renderer.RendererManager`,
   whose `activeRenderer` field is only ever set by a renderer plug-in calling
   `Renderer.register(...)`.
3. `fabric-renderer-indigo` only registers when
   `IndigoMixinConfigPlugin.shouldApplyIndigo()` is true. That check returns false if
   **any** mod declares the custom metadata value
   `fabric-renderer-api-v1:contains_renderer`.
4. Sodium 0.8.0+mc1.21.11 declares that value:

   ```json
   "custom": { "fabric-renderer-api-v1:contains_renderer": true }
   ```

   so Indigo disables itself (“Different rendering plugin detected; not applying
   Indigo.”).
5. Sodium is therefore responsible for registering the renderer, through
   `SodiumFabricMod.onInitializeClient()` →
   `FRAPIProvider.getInstance().register()`. `FRAPIProvider.INSTANCE` is resolved with
   `java.util.ServiceLoader` (`Services.loadOr`), falling back to a **no-op** provider
   when nothing is found.
6. Sodium **0.8.0** ships no
   `META-INF/services/net.caffeinemc.mods.sodium.client.services.FRAPIProvider`
   entry and no FRAPI implementation classes at all. The lookup silently returns the
   no-op provider, so `Renderer.register(...)` never runs and `activeRenderer` stays
   `null` → `Renderer.get()` throws on the first moving block.

Sodium **0.8.14** (the later release for the same Minecraft version) fixes exactly this:
it ships the service entry pointing at
`net.caffeinemc.mods.sodium.client.render.frapi.SodiumProvider`, and that provider
calls `Renderer.register(SodiumRenderer.INSTANCE)`.

So VYLO 4.0.0 shipped a stale Sodium build (0.8.0) that claims to be the renderer
provider while providing no renderer. VYLO itself has no mixin or entrypoint that
touches `RendererManager`, `FabricBlockModelRenderer` or renderer init order — its
`main` entrypoint only builds the client runtime.

## Fix

Bundled versions were moved to a set that registers a renderer:

| Mod | Was | Now | Why |
| --- | --- | --- | --- |
| Sodium | 0.8.0+mc1.21.11 | **0.8.14+mc1.21.11** | first 1.21.11 build shipping `SodiumProvider` (FRAPI renderer) |
| Sodium Extra | 0.8.0+mc1.21.11 | **0.9.4+mc1.21.11** | built against Sodium >= 0.8.14; still works on Fabric Loader >= 0.19.2 |
| Iris | 1.10.0+mc1.21.11 | **1.10.8+mc1.21.11** | “Fixes support for latest Sodium”, requires Sodium 0.8.x |
| Lithium | 0.21.3 | 0.21.3 (unchanged) | unrelated to rendering |

`fabric.mod.json` now also declares a minimum for these three ids
(`sodium >= 0.8.14`, `sodium-extra >= 0.9.4`, `iris >= 1.10.8`, nested jars satisfy
them). This matters on installs that still keep an old `sodium-0.8.0.jar` in `mods/`:
that jar cannot satisfy the constraint, so the bundled 0.8.14 wins instead of the
broken one.

### Supported dependency set (Minecraft 1.21.11)

* Fabric Loader 0.19.2+ (0.19.5 tested layout; 0.20.1 is the current stable)
* Fabric API 0.141.x (`fabric-renderer-api-v1` 8.0.3)
* Sodium 0.8.14 (pinned: Sodium Extra 0.9.5+ pins this exact version)
* Sodium Extra 0.9.4 (0.9.5/0.9.6 require Fabric Loader >= 0.20.1 and are not used)
* Iris 1.10.8

### Limitation

Sodium Extra 0.9.5+ and Sodium 0.8.15+ beta builds are not part of this bundle; using
them requires matching Fabric Loader 0.20.1+ and can re-introduce version conflicts
with the pinned Sodium. The client requires at least the versions above; newer Sodium
builds that also provide `SodiumProvider` remain compatible.

## Regression test

`tools/frapi-probe` reproduces the exact factory Fabric uses. It loads Sodium from a
directory, asks `ServiceLoader` for
`net.caffeinemc.mods.sodium.client.services.FRAPIProvider` (with tiny stubs of
`Renderer`/`RendererManager` so Minecraft is not needed) and reports how many
providers exist:

```
BEFORE  sodium 0.8.0   -> provider_count=0  FAIL: falls back to the no-op provider
AFTER   sodium 0.8.14  -> provider=net.caffeinemc.mods.sodium.client.render.frapi.SodiumProvider
                          provider_count=1  PASS
```

Run it with:

```bash
javac -d /tmp/frapi-stubs $(find tools/frapi-probe/stubs -name '*.java')
java -cp /tmp/frapi-stubs tools/frapi-probe/ProviderProbe.java \
     lib/sodium-fabric-0.8.14+mc1.21.11.jar \
     <slf4j-api.jar>
```

## What was verified / not verified

Verified:
* `gradlew remapJar` builds the client with the new nested jars.
* The built jar contains byte-identical copies of the four bundled mods and exactly one
  mod (Sodium 0.8.14) declares `contains_renderer`, and that jar contains the
  `FRAPIProvider` service pointing at `SodiumProvider`.
* `SodiumProvider.register()` bytecode calls
  `net.fabricmc.fabric.api.renderer.v1.Renderer.register(SodiumRenderer.INSTANCE)`.
* `ServiceLoader` resolution test above (before/after).
* VYLO contains no mixin/entrypoint that registers, suppresses or reorders renderer
  initialisation.

Not verified here: an actual client launch with pistons, particles, moving blocks and
item frames — that needs a running Minecraft client, which this environment cannot
launch. The crash path is `Renderer.get()` with no registered plug-in; the bundle now
registers one at client init, which is the condition that produced the exception.
