import { z } from "zod/v4";

export const FollowClubsInput = z.object({
  token: z.string().min(20).max(4096),
  platform: z.enum(["android", "ios"]),
  rangers: z.boolean(),
  chelsea: z.boolean(),
});

export const FollowClubs = z.object({ following: z.boolean() });
