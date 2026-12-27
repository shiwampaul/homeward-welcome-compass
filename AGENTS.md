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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- **Data access goes through server functions.** Pages never query the database from the browser; they call `src/lib/*.functions.ts`, whose handlers use `requireSupabaseAuth` and the helpers in the sibling `*.server.ts`. Why: every read and write is checked against the signed-in person on the server. Exception: listing photo uploads go from the browser straight to the private `listing-photos` bucket, into the person's own folder.
- **Sign-in is Lovable Cloud auth (email + password, Google).** `/auth` and `/reset-password` are public; `_authenticated/route.tsx` (`ssr: false`) is the only page gate; `__root.tsx` holds the only auth state listener. Why: the session lives in the browser, so a server-side gate loops.
- **Profiles are keyed by `users.auth_user_id`, not `users.id`.** `users.id` keeps the ID from the original Homeward database so imported saved places and reports stay attached. Why: imported profiles are claimed on first sign-in with a confirmed email by `claimLegacyProfile` (called from `getProfile`).
- **Route layout:** `_authenticated/_main/` also needs a completed profile and redirects to `/onboarding` otherwise. Guards read the profile with `queryClient.fetchQuery`, never `ensureQueryData`. Why: a cached "no profile" answer would loop people back to onboarding after they create one.
- **Migration status** lives in `.lovable/migrate-external-project/ledger.json`; update it when imported data or users arrive.
- **Installable without a service worker.** `public/manifest.webmanifest` plus head tags in `__root.tsx` make the app installable; `InstallButton` uses the install offer captured by the inline head script. Why: offline support was not asked for, and service workers break previews.
- **GitHub Pages is a second, static host.** `.github/workflows/deploy-pages.yml` builds with `GITHUB_PAGES_BASE` (SPA shell, router basepath) and `VITE_API_ORIGIN`; the browser then calls the published Lovable app's server functions (`src/lib/hosting.ts`, CORS and CSRF allow-list in `src/start.ts`). Reference files in `public/` with `asset()` and build emailed links with `pageUrl()`, never a bare `/path`. Why: Pages serves from a sub-folder and cannot run server code, so both hosts must be built from the same commit and the Lovable app must stay published.
