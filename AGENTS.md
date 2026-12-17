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

- The Google Sheet is the only data store (`src/lib/sheet-schema.ts` lists tabs and columns); no database. Why: the organiser must be able to edit everything in a spreadsheet.
- The sheet holds raw entries only; every table, total and position is computed in `src/lib/tour-compute.ts` (pure, unit-tested). Why: no spreadsheet formulas to break.
- Sheet and Drive are reached only from `*.server.ts` through the connector gateway; writes require the `ADMIN_PASSCODE` secret, checked in each server function. Why: the sheet and photo folder stay private.
- `__root.tsx` loads the sheet once and shares it through `TourContext`; pages read `useTour()` instead of fetching. Why: one sheet read per visit and per minute, within Google's quota.
- Photos are served via `/api/photos/$id`, which only returns images inside the tour's Drive folder. Why: the folder is never shared publicly.
