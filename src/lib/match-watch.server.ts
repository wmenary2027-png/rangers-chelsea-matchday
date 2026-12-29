// Watches each club's match and tells every phone that follows the club. Called once a minute by the schedule.
import type { Database } from "@/integrations/supabase/types";

import { type ClubKey, inWindow, liveLook, newsOf, nextMatch, type Push, type Watched } from "./match-watch";

type Row = Database["public"]["Tables"]["match_watch"]["Row"];

const teams: Record<ClubKey, { id: string; league: string }> = {
  rangers: { id: "257", league: "sco.1" },
  chelsea: { id: "363", league: "eng.1" },
};
const FEED = "https://site.api.espn.com/apis/site/v2/sports/soccer";
const LOOK_UP_MS = 30 * 60_000;

async function feed(path: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${FEED}/${path}`, {
    headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36" },
  });
  if (!res.ok) throw new Error(`Score feed answered ${res.status} for ${path}`);
  return (await res.json()) as Record<string, unknown>;
}

function fromRow(row: Row): Watched | undefined {
  if (!row.match_id || !row.kick_off) return undefined;
  return {
    matchId: row.match_id,
    league: row.league ?? "",
    kickOff: row.kick_off,
    state: row.state as Watched["state"],
    homeName: row.home_name,
    awayName: row.away_name,
    atHome: row.at_home,
    competition: row.competition,
    homeScore: row.home_score,
    awayScore: row.away_score,
  };
}

/** Sends one notification to every phone subscribed to the club's topic. */
export async function sendToClub(club: ClubKey, push: Push, matchId: string, validateOnly = false): Promise<void> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!lovableKey || !connectionKey) throw new Error("Firebase is not connected to this project");
  const res = await fetch("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
    method: "POST",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(validateOnly ? { validate_only: true } : {}),
      message: {
        topic: club,
        notification: { title: push.title, body: push.body },
        data: { club, matchId },
        android: { priority: "HIGH" },
        apns: { payload: { aps: { sound: "default" } } },
      },
    }),
  });
  if (!res.ok) {
    const detail = await res.text();
    console.error(`Firebase send failed [${res.status}]: ${detail}`);
    throw new Error(`Firebase send failed [${res.status}]: ${detail}`);
  }
}

export async function watchMatches(now = Date.now()): Promise<{ club: ClubKey; sent?: string; state: string }[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: rows, error } = await supabaseAdmin.from("match_watch").select("*");
  if (error) throw error;
  const report: { club: ClubKey; sent?: string; state: string }[] = [];
  for (const club of ["rangers", "chelsea"] as const) {
    const row = rows.find((r) => r.club === club);
    if (!row) continue;
    const before = fromRow(row);
    let after = before;
    let lookedUp = row.looked_up_at;
    const settled = !before || before.state === "finished" || before.state === "postponed";
    const stale = now - new Date(row.looked_up_at).getTime() > LOOK_UP_MS;
    if (before && !settled && inWindow(before.kickOff, now)) {
      after = liveLook(await feed(`${before.league || teams[club].league}/scoreboard/${before.matchId}`), before);
    } else if (settled || stale) {
      // Between matches: find the next one, at most every half hour.
      if (!stale && settled && before) {
        report.push({ club, state: before.state });
        continue;
      }
      const [coming, played] = await Promise.all([
        feed(`all/teams/${teams[club].id}/schedule?fixture=true`),
        feed(`all/teams/${teams[club].id}/schedule`),
      ]);
      after = nextMatch({ events: [...((played["events"] as unknown[]) ?? []), ...((coming["events"] as unknown[]) ?? [])] }, teams[club].id, now) ?? before;
      lookedUp = new Date(now).toISOString();
    }
    if (!after) {
      await supabaseAdmin.from("match_watch").update({ looked_up_at: lookedUp }).eq("club", club);
      report.push({ club, state: "none" });
      continue;
    }
    const push = newsOf(before, after);
    // The new state is saved before sending, so a failed send is never repeated a minute later as a second alert.
    const { error: saveError } = await supabaseAdmin
      .from("match_watch")
      .update({
        match_id: after.matchId,
        league: after.league,
        kick_off: after.kickOff,
        state: after.state,
        home_name: after.homeName,
        away_name: after.awayName,
        at_home: after.atHome,
        competition: after.competition,
        home_score: after.homeScore,
        away_score: after.awayScore,
        looked_up_at: lookedUp,
        updated_at: new Date(now).toISOString(),
      })
      .eq("club", club);
    if (saveError) throw saveError;
    if (push) await sendToClub(club, push, after.matchId);
    report.push({ club, state: after.state, ...(push ? { sent: push.title } : {}) });
  }
  return report;
}
