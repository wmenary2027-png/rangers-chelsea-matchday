import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { watchMatches } from "@/lib/match-watch.server";

// Called once a minute by the project's schedule, never by the phone: looks at each club's match and sends
// kick-off, goals and full time to the phones that follow the club.
export const Route = createFileRoute("/api/public/jobs/match-alerts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        try {
          return Response.json({ success: true, clubs: await watchMatches() });
        } catch (error) {
          console.error("match-alerts failed", error);
          return Response.json({ success: false }, { status: 500 });
        }
      },
    },
  },
});
