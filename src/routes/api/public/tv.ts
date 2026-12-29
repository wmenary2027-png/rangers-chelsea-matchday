import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

// A phone reads the UK television listing itself; a browser is refused by it, so there the app asks here.
// One fixed public page, passed on as it is: nothing here is about a person, so no sign-in is asked for.
export const Route = createFileRoute("/api/public/tv")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getTvPage",
        output: z.object({ html: z.string() }),
        public: true,
        handler: async () => {
          const res = await fetch("https://www.live-footballontv.com/", {
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36" },
          });
          if (!res.ok) throw apiError(502, "The television listing could not be read");
          return { html: await res.text() };
        },
      }),
    ),
  },
});
