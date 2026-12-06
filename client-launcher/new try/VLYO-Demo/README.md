# VLYO Client — standalone frontend demo

VLYO is an independent Minecraft Java Edition ecosystem. This project is a separate React frontend demonstration; it does not modify or import the Refract launcher, and it does not include Tauri, Rust, game files, live authentication, online services, or a connected game engine.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```powershell
npm install
npm run dev
```

For a production build:

```powershell
npm run build
npm run preview
```

Run the configured linter with `npm run lint`.

## Phase 1 scope

- Branded desktop shell with a simulated title bar, compact grouped navigation, consistent Lucide icons, responsive layouts, and reusable shadcn-style UI primitives.
- A semantic graphite-and-steel-blue design system with restrained translucent shell surfaces, dark/light themes, keyboard focus states, and reduced-motion support.
- Minecraft-first home view with selected-profile artwork, play preview, useful launcher details, recent profiles, and a roadmap update.
- Refined installation management, local preferences, roadmap, and dialogs using the same design system.
- Phase 1.5 identity experience: demonstration VLYO sign-in, registration, Google account selection, recovery and sign-out, plus separate Microsoft-linked and offline Minecraft player profiles.
- Multiple player identities per VLYO account, profile details and appearance, an active-player switcher, and local browser persistence for demo account/profile metadata only.
- Phase 1.6 social identity preview: editable public player profiles, discovery, demo follow/friend relationships, privacy controls, and fictional creator, achievement, cosmetic, video, server, and Esports previews.
- Social profile edits, relationship state, and privacy preferences are stored locally for this browser demo only. Directory members and all social metrics are fictional; no social action contacts another user or service.
- Local demo interactions for profile creation and selection, search, loader filters, grid/list view, settings, and launch preview.
- Launcher installations and supported appearance/game preferences are saved in this browser for the demo only. Startup and tray preferences are previews; they do not control the browser window.
- A roadmap view preserving the V1–V5 product stages. Unbuilt product areas link to the roadmap instead of implying they are operational.
- Authentication, Microsoft connection, player statistics, launcher, runtime and activity details are mock data. Passwords and OAuth/Microsoft credentials are never stored. The launch preview never starts a game or downloads files.
- Offline identities are not official Minecraft accounts, do not authenticate ownership, and cannot join servers requiring a Microsoft-authenticated account.

## Development sequence

1. **Phase 1 — Foundation:** brand system, app shell, navigation, home dashboard, first launcher screens and usable basic preferences.
2. **Phase 1.5 — Identity management:** demonstrate one VLYO account managing multiple Microsoft-linked or offline Minecraft player profiles. Keep authentication, Google account choice, Microsoft connection and recovery explicitly simulated; persist only non-secret demo identity data locally.
3. **Phase 1.6 — Social identity preview (current addition):** public player profiles, discovery, local follow/friend interactions, profile editing and privacy controls. All members and social records are fictional demo data, not live community services.
4. **Phase 2 — Complete V1:** finish installation/version/modloader management, mods and modpacks, Java/memory/game settings, logs, PvP HUD and crosshair; then design membership, website and admin previews. Preserve the four plans: Lite and Studio are free; Private is ₹349/month; Private+ is ₹799/month. The first-15-day launch offer is ₹199/month for Private and ₹399/month for Private+, then standard renewal pricing.
5. **Phase 3 — V2 services:** hosting dashboard, separate Android product preview, cloud sync, Social, Shop and account-linked Inventory. Keep hosting and purchases simulated until real integrations are separately approved.
6. **Phase 4 — V3 community and competition:** public Global SMP, fair Esports, expanded Social, and Reels V1–V2 (basic video and discovery) after account, Social and moderation foundations.
7. **Phase 5 — V4 creator and global expansion:** approved Creator Marketplace, hosting and international expansion, then Reels V3–V4 creator economy and monetization only after eligibility, moderation, fraud, payment and payout safeguards are ready.
8. **Phase 6 — V5 global ecosystem:** scale infrastructure, Windows/Android clients, communities, Esports and Shop/Marketplace; Reels V5 global expansion.
9. **Integration preparation:** review and refine the complete frontend first, then prepare approved interfaces for eventual Tauri 2 / React / TypeScript / Rust integration. No native or backend wiring is part of this demo phase.

## Product guardrails

- Future services are roadmap items until built, tested and announced as released.
- Membership benefits and renewal pricing must match the VLYO guide; Shop purchases remain separate.
- Cosmetics are visual-only, and membership never grants competitive gameplay advantages.
- Global SMP remains open without a paid VLYO membership.
- Reels views, server-page visits, connection clicks and verified player joins are separate metrics. Creator income is never guaranteed.
- Demo social relationships, reports and blocks are local-only; profile reports are not sent to a moderation team or service.
- VLYO is not affiliated with or endorsed by Mojang Studios or Microsoft.

## Structure

Feature screens live under `src/features`, shared shell and primitives under `src/components`, local mock data under `src/data`, and demo-only state/services under `src/lib`. Identity types and providers are in `src/types/identity.ts` and `src/lib/identity`; social types, services and provider are isolated in `src/types/social.ts` and `src/lib/social`. The `public/world-art.svg` illustration is original artwork for this prototype.
