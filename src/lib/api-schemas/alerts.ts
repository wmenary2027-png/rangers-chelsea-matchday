import { z } from "zod/v4";

/** The alerts the server sends; the reminder an hour before is the phone's own. */
export const pushKinds = ["lineups", "kickoff", "goal", "red", "half", "full"] as const;

export const FollowClubsInput = z.object({
  token: z.string().min(20).max(4096),
  platform: z.enum(["android", "ios"]),
  rangers: z.boolean(),
  chelsea: z.boolean(),
  // Matches the phone wants to hear nothing about. Left out by copies of the app from before muting existed.
  muted: z.array(z.string().regex(/^\d{1,20}$/)).max(30).optional(),
  // Which alerts the phone wants. Left out by copies of the app from before there was a choice.
  kinds: z.array(z.enum(pushKinds)).max(pushKinds.length).optional(),
});

export const FollowClubs = z.object({ following: z.boolean() });
