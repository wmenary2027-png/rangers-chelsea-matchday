// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface FollowClubsInput {
  token: string;
  platform: "android" | "ios";
  rangers: boolean;
  chelsea: boolean;
  /**
   * @maxItems 30
   */
  muted?: string[];
  /**
   * @maxItems 6
   */
  kinds?: ("lineups" | "kickoff" | "goal" | "red" | "half" | "full")[];
}
export interface FollowClubsOutput {
  following: boolean;
}
export function followClubs(input: FollowClubsInput): Promise<FollowClubsOutput> {
  return api.post<FollowClubsOutput>(`/api/public/alerts`, input);
}

export interface GetClubFitnessOutput {
  players: {
    first: string;
    second: string;
    web: string;
    status: string;
    news: string;
    chance: number | null;
  }[];
}
export function getClubFitness(): Promise<GetClubFitnessOutput> {
  return api.get<GetClubFitnessOutput>(`/api/public/fitness`);
}

export interface GetClubNewsInput {
  club: "rangers" | "chelsea";
}
export interface GetClubNewsOutput {
  articles: {
    id: string;
    title: string;
    summary?: string;
    url: string;
    image?: string;
    published: string;
    source: string;
  }[];
}
export function getClubNews(input: GetClubNewsInput): Promise<GetClubNewsOutput> {
  return api.get<GetClubNewsOutput>(`/api/public/news` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetMatchSummaryInput {
  matchId: string;
}
export interface GetMatchSummaryOutput {
  summary: string | null;
  writtenAt: string | null;
  unavailable: boolean;
  paused: boolean;
}
export function getMatchSummary(input: GetMatchSummaryInput): Promise<GetMatchSummaryOutput> {
  return api.get<GetMatchSummaryOutput>(`/api/public/summary` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetTvPageOutput {
  html: string;
}
export function getTvPage(): Promise<GetTvPageOutput> {
  return api.get<GetTvPageOutput>(`/api/public/tv`);
}
