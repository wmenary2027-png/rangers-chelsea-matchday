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
- The web app at the project root exists only as the phone app's server (`src/routes/api/public/`); it has no pages of its own. Why: browsers and closed-app alerts need a server, the screens all live in `expo/`.
- News is read from the papers' feeds directly on a phone; in a browser the feeds refuse, so Quick view asks the server's `getClubNews` operation. Never route news through third-party relay sites: they rate-limit and fail.
- Closed-app alerts are sent phone by phone from the once-a-minute job `src/routes/api/public/jobs/match-alerts.ts` to the addresses in `alert_phones`, which each phone files with `followClubs`. Why: the Firebase connection cannot manage topics, and the app has no sign-in, so a phone is stored only after Firebase confirms its address is real.
- Injuries, suspensions and transfers are parsed on the phone from Transfermarkt's club pages (`expo/lib/transfermarkt.ts`), and UK channels from one TV listing page (`expo/lib/tv.ts`), which a browser can only reach through the server's `getTvPage`. Why: the score feed carries none of these; one parser each, kept on the phone.
- Live TV comes only from the provider the user signs in to with Xtream Codes details (`expo/lib/xtream.ts`, `expo/lib/useXtream.ts`); the details stay in the phone's secure store and never pass through the server. Why: they are the user's own subscription, and many providers serve plain http, which is why cleartext is allowed in `expo/app.json`.
- AI match summaries are written only by the once-a-minute job (`src/lib/match-summary.server.ts`, one match a run, state in `match_summaries` and `summary_job`); the phone's `getMatchSummary` only reads them. Why: the app has no sign-in, so nothing a phone calls may start a model call.
