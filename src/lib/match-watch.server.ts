// Watches each club's match and tells every phone that follows the club. Called once a minute by the schedule.
import type { Database } from "@/integrations/supabase/types";

import { beforeKickOff, type ClubKey, hears, inWindow, liveLook, newsOf, nextMatch, type Push, teamsNamed, type Watched, wants } from "./match-watch";

type Row = Database["public"]["Tables"]["match_watch"]["Row"];

export const teams: Record<ClubKey, { id: string; league: string }> = {
  rangers: { id: "257", league: "sco.1" },
  chelsea: { id: "363", league: "eng.1" },
};
const FEED = "https://site.api.espn.com/apis/site/v2/sports/soccer";
const LOOK_UP_MS = 30 * 60_000;

export async function feed(path: string): Promise<Record<string, unknown>> {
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
    redHome: row.red_home,
    redAway: row.red_away,
    halfTime: row.half_time,
    lineUps: row.line_ups,
  };
}

const GATEWAY = "https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send";

type Sent = "sent" | "gone" | "failed";

/** Sends one notification to one phone. "gone" means Firebase no longer knows the phone. */
async function sendToPhone(token: string, club: ClubKey, push: Push, matchId: string, validateOnly = false): Promise<Sent> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!lovableKey || !connectionKey) throw new Error("Firebase is not connected to this project");
  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(validateOnly ? { validate_only: true } : {}),
      message: {
        token,
        notification: { title: push.title, body: push.body },
        // "kind" tells the app which of its notifications this is, so a tap opens the match.
        data: { kind: "score", club, matchId },
        android: { priority: "HIGH", notification: { channel_id: "score" } },
        apns: { payload: { aps: { sound: "default" } } },
      },
    }),
  });
  if (res.ok) return "sent";
  const detail = await res.text();
  if (res.status === 404 || (res.status === 400 && /registration token/i.test(detail))) return "gone";
  console.error(`Firebase send failed [${res.status}]: ${detail}`);
  return "failed";
}

/** Whether Firebase accepts this as a real phone of this app; nothing is delivered. */
export async function knownPhone(token: string): Promise<boolean> {
  const answer = await sendToPhone(token, "rangers", { kind: "goal", title: "Check", body: "Check" }, "0", true);
  if (answer === "failed") throw new Error("Firebase could not check the phone");
  return answer === "sent";
}

const PAGE = 500;
const AT_ONCE = 25;

/** Sends one notification to every phone that follows the club and has not muted the match, and forgets phones Firebase no longer knows. */
export async function sendToClub(club: ClubKey, push: Push, matchId: string): Promise<{ sent: number; failed: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const count = { sent: 0, failed: 0 };
  let after = "";
  for (;;) {
    const { data, error } = await supabaseAdmin
      .from("alert_phones")
      .select("token, muted, kinds")
      .eq(club, true)
      .gt("token", after)
      .order("token")
      .limit(PAGE);
    if (error) throw error;
    if (!data.length) break;
    after = data[data.length - 1]!.token;
    for (let i = 0; i < data.length; i += AT_ONCE) {
      const batch = data.slice(i, i + AT_ONCE).filter((p) => hears(p, matchId) && wants(p, push.kind));
      const answers = await Promise.all(batch.map((p) => sendToPhone(p.token, club, push, matchId).catch((): Sent => "failed")));
      const gone = batch.filter((_, n) => answers[n] === "gone").map((p) => p.token);
      count.sent += answers.filter((a) => a === "sent").length;
      count.failed += answers.filter((a) => a === "failed").length;
      if (gone.length) await supabaseAdmin.from("alert_phones").delete().in("token", gone);
    }
    if (data.length < PAGE) break;
  }
  return count;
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
    } else if (before && before.state === "scheduled" && !before.lineUps && beforeKickOff(before.kickOff, now)) {
      // In the run-up to kick-off, look for the teams being named. A miss here is tried again next minute.
      const named = await feed(`${before.league || teams[club].league}/summary?event=${before.matchId}`).then(teamsNamed, () => false);
      if (named) after = { ...before, lineUps: true };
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
      const found = nextMatch({ events: [...((played["events"] as unknown[]) ?? []), ...((coming["events"] as unknown[]) ?? [])] }, teams[club].id, now);
      // The fixture list knows nothing of the teams being named: keep that for the match already being watched.
      after = found ? (found.matchId === before?.matchId && before.lineUps ? { ...found, lineUps: true } : found) : before;
      lookedUp = new Date(now).toISOString();
    }
    if (!after) {
      await supabaseAdmin.from("match_watch").update({ looked_up_at: lookedUp }).eq("club", club);
      report.push({ club, state: "none" });
      continue;
    }
    const pushes = newsOf(before, after);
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
        red_home: after.redHome ?? 0,
        red_away: after.redAway ?? 0,
        half_time: after.halfTime ?? false,
        line_ups: after.lineUps ?? false,
        looked_up_at: lookedUp,
        updated_at: new Date(now).toISOString(),
      })
      .eq("club", club);
    if (saveError) throw saveError;
    for (const push of pushes) await sendToClub(club, push, after.matchId);
    report.push({ club, state: after.state, ...(pushes.length ? { sent: pushes.map((p) => p.title).join("; ") } : {}) });
  }
  return report;
}
