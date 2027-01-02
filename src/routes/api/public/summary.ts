import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MatchSummary, MatchSummaryInput } from "@/lib/api-schemas/summary";

// Reads a report the once-a-minute job has already written. Nothing is written here, so asking costs nothing and
// no sign-in is needed: a report of a public football match is not about the caller. The tables are closed to
// direct reads, so this route reads them with the server's own access and answers only the fields below.
export const Route = createFileRoute("/api/public/summary")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMatchSummary",
        input: MatchSummaryInput,
        output: MatchSummary,
        public: true,
        handler: async ({ input }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const [row, job] = await Promise.all([
            supabaseAdmin.from("match_summaries").select("summary, written_at, failed_reason, attempted_at").eq("match_id", input.matchId).maybeSingle(),
            supabaseAdmin.from("summary_job").select("paused_reason").eq("id", "summaries").maybeSingle(),
          ]);
          if (row.error) throw row.error;
          if (job.error) throw job.error;
          const summary = row.data?.summary ?? null;
          // A report begun long ago and never stored was cut off; it is not asked for a second time.
          const tried = row.data?.attempted_at ? Date.parse(row.data.attempted_at) : undefined;
          const cutOff = tried !== undefined && Date.now() - tried > 15 * 60_000;
          return {
            summary,
            writtenAt: summary && row.data?.written_at ? new Date(row.data.written_at).toISOString() : null,
            unavailable: !summary && (Boolean(row.data?.failed_reason) || cutOff),
            paused: !summary && Boolean(job.data?.paused_reason),
          };
        },
      }),
    ),
  },
});
