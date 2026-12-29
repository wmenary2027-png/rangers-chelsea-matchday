import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { FollowClubs, FollowClubsInput } from "@/lib/api-schemas/alerts";
import { knownPhone } from "@/lib/match-watch.server";

// The app has no sign-in, so this is open: a phone files its alert address and the clubs it follows. An address is
// stored only after Firebase confirms it belongs to a real install of this app, so made-up ones are refused.
export const Route = createFileRoute("/api/public/alerts")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "followClubs",
        input: FollowClubsInput,
        output: FollowClubs,
        public: true,
        handler: async ({ input }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          if (!input.rangers && !input.chelsea) {
            const { error } = await supabaseAdmin.from("alert_phones").delete().eq("token", input.token);
            if (error) throw error;
            return { following: false };
          }
          if (!(await knownPhone(input.token))) throw apiError(400, "This phone is not known to the alert service");
          const { error } = await supabaseAdmin.from("alert_phones").upsert({
            token: input.token,
            platform: input.platform,
            rangers: input.rangers,
            chelsea: input.chelsea,
            // A copy of the app that sends no list leaves the saved one as it is.
            ...(input.muted ? { muted: input.muted } : {}),
            ...(input.kinds ? { kinds: input.kinds } : {}),
            updated_at: new Date().toISOString(),
          });
          if (error) throw error;
          return { following: true };
        },
      }),
    ),
  },
});
