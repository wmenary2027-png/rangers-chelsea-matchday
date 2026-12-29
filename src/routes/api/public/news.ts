import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { ClubNews, ClubNewsInput } from "@/lib/api-schemas/news";
import { gatherNews } from "@/lib/news-feeds.server";

// Public headlines from public feeds: nothing here is about a person, so no sign-in is asked for.
export const Route = createFileRoute("/api/public/news")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getClubNews",
        input: ClubNewsInput,
        output: ClubNews,
        public: true,
        handler: async ({ input }) => ({ articles: await gatherNews(input.club) }),
      }),
    ),
  },
});
