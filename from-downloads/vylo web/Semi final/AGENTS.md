<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Admin data lives in one in-memory store (`src/lib/vlyo/store.tsx`, seeded by `src/lib/vlyo/seed.ts`); pages read with `useDB` and write only through `useActions`, so a backend can later replace the action bodies without touching pages.
- Seed data is generated with a fixed-seed RNG and a fixed sample clock (`NOW`), and dates are formatted in UTC/IST helpers, so server and browser render identically.
- The 30 admin modules are declared once in `src/lib/vlyo/modules.ts`; the sidebar, global search, permissions matrix and tests derive from it.
- Admin pages compose the shared kit in `src/components/admin/kit` (DataTable, FormModal, useConfirm, DetailSheet, charts) instead of bespoke tables/dialogs, to keep behaviour and look consistent.
- Table scroll wrappers (`overflow-x-auto`) are also `relative`, so hidden screen-reader labels inside wide tables cannot widen the page on phones.
- Route files must not contain `.client.` or `.server.` in their names; TanStack import protection rejects them and every page fails to load.
- Full-screen overlays (e.g. the phone menu) render outside any element using `glass`/backdrop-filter, because a blurred ancestor traps `position: fixed` children inside its own box.
- Custom hover utilities in `src/styles.css` wrap `:hover` in `@media (hover: hover)` so tapped cards don't stay stuck in their hover state on Android/iOS.
