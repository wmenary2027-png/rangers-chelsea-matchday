import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { writeSummaries } from "@/lib/match-summary.server";
import { watchMatches } from "@/lib/match-watch.server";

// Called once a minute by the project's schedule, never by the phone: looks at each club's match and sends
// kick-off, goals and full time to the phones that follow the club, then writes the report of a finished match.
export const Route = createFileRoute("/api/public/jobs/match-alerts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        let clubs: Awaited<ReturnType<typeof watchMatches>>;
        try {
          clubs = await watchMatches();
        } catch (error) {
          console.error("match-alerts failed", error);
          return Response.json({ success: false }, { status: 500 });
        }
        // After the alerts, so a slow report never holds a goal back: at most one finished match is written up a run.
        const summary = await writeSummaries().catch((error: unknown) => {
          console.error("match summaries failed", error);
          return { state: "error" as const };
        });
        return Response.json({ success: true, clubs, summary });
      },
    },
  },
});
