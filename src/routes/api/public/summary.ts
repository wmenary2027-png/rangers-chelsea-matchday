import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MatchSummary, MatchSummaryInput } from "@/lib/api-schemas/summary";

// Reads a report the once-a-minute job has already written. Nothing is written here, so asking costs nothing and
// no sign-in is needed: a report of a public football match is not about the caller.
export const Route = createFileRoute("/api/public/summary")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMatchSummary",
        input: MatchSummaryInput,
        output: MatchSummary,
        public: true,
        handler: async ({ input, supabase }) => {
          const [row, job] = await Promise.all([
            supabase.from("match_summaries").select("summary, written_at, failed_reason").eq("match_id", input.matchId).maybeSingle(),
            supabase.from("summary_job").select("paused_reason").eq("id", "summaries").maybeSingle(),
          ]);
          if (row.error) throw row.error;
          if (job.error) throw job.error;
          const summary = row.data?.summary ?? null;
          return {
            summary,
            writtenAt: summary && row.data?.written_at ? new Date(row.data.written_at).toISOString() : null,
            unavailable: !summary && Boolean(row.data?.failed_reason),
            paused: !summary && Boolean(job.data?.paused_reason),
          };
        },
      }),
    ),
  },
});
