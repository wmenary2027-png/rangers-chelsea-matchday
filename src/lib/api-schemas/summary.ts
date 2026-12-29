import { z } from "zod/v4";

export const MatchSummaryInput = z.object({ matchId: z.string().regex(/^\d{1,20}$/) });

export const MatchSummary = z.object({
  // The report, once written. Null while it is still to come, or when none could be written.
  summary: z.string().nullable(),
  writtenAt: z.iso.datetime({ offset: true }).nullable(),
  // No report could be written for this match, and none will be tried again by itself.
  unavailable: z.boolean(),
  // The writing of reports has been stopped for now, for every match.
  paused: z.boolean(),
});
