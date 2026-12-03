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

- Koli label QR codes encode the public tracking URL `/lacak/<tracking_token>?pl=&koli=&total=` (legacy `MRX|pl|koli|total` still parses); public tracking reads only via the token-gated `public_track_packing_list` RPC (public-safe fields only); scan matching is deterministic in `src/lib/koli-verify.ts` and the AI Gateway only writes the summary — keeps verification correct even when AI is unavailable.
- The app is a plain Vite React SPA (index.html + src/main.tsx, no TanStack Start/SSR/Nitro, no createServerFn) built to `dist/` for Firebase Hosting with an SPA rewrite; all data goes through the browser Supabase client and RLS/SQL functions — static hosting has no server runtime.
- Lovable asset pointers are mirrored into `public/media` (`npm run sync:media`) and rewritten at build time; Firebase has no `/__l5e` proxy.
- Both `/t/$trackingCode` and `/lacak/$token` render the same public tracking view and call the same token-gated RPC; the existing token identifies a Packing List, not a unique koli, so per-koli QR payloads must not discard koli identity without a persisted mapping.
- Mount Swarm Rebuild only in the public promotion route files listed by `swarmPages` (never shared layouts); guard initialization with that exact allowlist, stop when the pathname changes, and restore styles, scroll, overlays and API so internal pages never initialize animation.
- Swarm scheduling assigns visible native targets to the least-used idle operators independently, caching target bounds per frame; offscreen targets cannot block visible jobs, and idle operators stay in view while waiting for scroll-story scenes.
- While `data-swarm-running` is set, the journey engine draws the WebGL backdrop at ~20 fps and skips caption style writes (CSS overrides them); swarm writes styles only when rounded values change — keeps the overlay cheap on phones.
