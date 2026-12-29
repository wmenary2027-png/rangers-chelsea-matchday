import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

const Player = z.object({
  first: z.string(),
  second: z.string(),
  web: z.string(),
  status: z.string(),
  news: z.string(),
  chance: z.number().nullable(),
});

// A phone reads the Premier League's public fitness notes itself; a browser is refused by them, so there the app
// asks here. Chelsea's players only, passed on as they are: public news about footballers, so no sign-in is asked for.
export const Route = createFileRoute("/api/public/fitness")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getClubFitness",
        output: z.object({ players: z.array(Player) }),
        public: true,
        handler: async () => {
          const res = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", {
            headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36" },
          });
          if (!res.ok) throw apiError(502, "The fitness notes could not be read");
          const json = (await res.json()) as { teams?: { id: number; name: string }[]; elements?: Record<string, unknown>[] };
          const team = json.teams?.find((t) => t.name === "Chelsea")?.id;
          const players = (json.elements ?? [])
            .filter((e) => team !== undefined && e["team"] === team)
            .map((e) => ({
              first: String(e["first_name"] ?? ""),
              second: String(e["second_name"] ?? ""),
              web: String(e["web_name"] ?? ""),
              status: String(e["status"] ?? ""),
              news: String(e["news"] ?? ""),
              chance: typeof e["chance_of_playing_next_round"] === "number" ? e["chance_of_playing_next_round"] : null,
            }));
          return { players };
        },
      }),
    ),
  },
});
