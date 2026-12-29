import { z } from "zod/v4";

export const NewsArticle = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().optional(),
  url: z.string(),
  image: z.string().optional(),
  published: z.iso.datetime({ offset: true }),
  source: z.string(),
});

export const ClubNews = z.object({ articles: z.array(NewsArticle) });
export const ClubNewsInput = z.object({ club: z.enum(["rangers", "chelsea"]) });
