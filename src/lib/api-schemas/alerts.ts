import { z } from "zod/v4";

export const FollowClubsInput = z.object({
  token: z.string().min(20).max(4096),
  platform: z.enum(["android", "ios"]),
  rangers: z.boolean(),
  chelsea: z.boolean(),
  // Matches the phone wants to hear nothing about. Left out by copies of the app from before muting existed.
  muted: z.array(z.string().regex(/^\d{1,20}$/)).max(30).optional(),
});

export const FollowClubs = z.object({ following: z.boolean() });
