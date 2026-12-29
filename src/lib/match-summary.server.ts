// Writes the AI report of each finished Rangers and Chelsea match, one a minute at most, from the once-a-minute job.
// Phones only ever read what is stored here, so nothing a phone does can start a model call.
import { GatewayError, PaymentRequiredError, PermissionDeniedError, RateLimitError, RequestRejectedError, AuthenticationError, ConfigurationError, streamResponse } from "@lovable.dev/ai-gateway";

import { feed, teams } from "./match-watch.server";
import { finishedMatches, matchFacts, SUMMARY_INSTRUCTIONS, type SummaryClub, tidySummary } from "./match-summary";

const MINUTE = 60_000;
const LEASE_MS = 5 * MINUTE;
const LIST_MS = 30 * MINUTE;
// The feed's goals and figures settle a little after the whistle.
const SETTLE_MS = 3 * MINUTE;
const PROBE_MS = 6 * 60 * MINUTE;

/** Thrown when the model's answer cannot be used as a report; the match is not tried again by itself. */
class NoReport extends Error {}

async function write(facts: string): Promise<string> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: SUMMARY_INSTRUCTIONS,
    input: facts,
    reasoning: { effort: "low" },
  });
  let text = "";
  let completed = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.completed") completed = true;
    else if (event.type === "response.incomplete") throw new NoReport("The report was cut short");
  }
  if (!completed) throw new NoReport("The report did not finish");
  const report = tidySummary(text);
  if (!report) throw new NoReport("The model wrote nothing usable");
  return report;
}

export type SummaryRun = { state: "paused" | "busy" | "idle" | "written" | "skipped" | "stopped"; matchId?: string };

export async function writeSummaries(now = Date.now()): Promise<SummaryRun> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const iso = (ms: number) => new Date(ms).toISOString();

  // Stopped by an earlier refusal: nothing is asked of the model until the pause runs out, and then one match is tried.
  const { data: job, error: jobError } = await supabaseAdmin.from("summary_job").select("*").eq("id", "summaries").single();
  if (jobError) throw jobError;
  if (job.paused_reason && (!job.resume_at || Date.parse(job.resume_at) > now)) return { state: "paused" };

  // One run at a time: a run that overlaps another leaves at once. The lease runs out by itself if a run dies.
  const { data: lease, error: leaseError } = await supabaseAdmin
    .from("summary_job")
    .update({ lease_until: iso(now + LEASE_MS), updated_at: iso(now) })
    .eq("id", "summaries")
    .or(`lease_until.is.null,lease_until.lt.${iso(now)}`)
    .select("id");
  if (leaseError) throw leaseError;
  if (!lease.length) return { state: "busy" };

  const pause = async (reason: string, resumeAt: number | null) => {
    console.error(`Match summaries paused: ${reason}`);
    await supabaseAdmin
      .from("summary_job")
      .update({ paused_reason: reason, resume_at: resumeAt === null ? null : iso(resumeAt), updated_at: iso(Date.now()) })
      .eq("id", "summaries");
  };

  try {
    // The queue: every finished match of the season, added once. A match just ended is added from the watch at once.
    const { data: watched, error: watchError } = await supabaseAdmin.from("match_watch").select("club, match_id, league, kick_off, state");
    if (watchError) throw watchError;
    const due = watched
      .filter((w) => w.state === "finished" && w.match_id && w.kick_off)
      .map((w) => ({ match_id: w.match_id as string, club: w.club, league: w.league || teams[w.club as SummaryClub].league, kick_off: w.kick_off as string }));
    if (!job.listed_at || now - Date.parse(job.listed_at) > LIST_MS) {
      for (const club of ["rangers", "chelsea"] as const) {
        const played = finishedMatches(await feed(`all/teams/${teams[club].id}/schedule`));
        due.push(...played.map((m) => ({ match_id: m.matchId, club, league: m.league, kick_off: m.kickOff })));
      }
      await supabaseAdmin.from("summary_job").update({ listed_at: iso(now) }).eq("id", "summaries");
    }
    if (due.length) {
      const { error } = await supabaseAdmin.from("match_summaries").upsert(due, { onConflict: "match_id", ignoreDuplicates: true });
      if (error) throw error;
    }

    // One match a run, the latest first.
    const { data: next, error: nextError } = await supabaseAdmin
      .from("match_summaries")
      .select("match_id, club, league")
      .is("summary", null)
      .is("failed_reason", null)
      .is("attempted_at", null)
      .lt("queued_at", iso(now - SETTLE_MS))
      .order("kick_off", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (nextError) throw nextError;
    if (!next) return { state: "idle" };

    const giveUp = async (reason: string) => {
      console.error(`No summary for match ${next.match_id}: ${reason}`);
      await supabaseAdmin.from("match_summaries").update({ failed_reason: reason }).eq("match_id", next.match_id);
    };

    // A feed that does not answer is tried again next minute: nothing has been asked of the model yet.
    const facts = matchFacts(await feed(`${next.league}/summary?event=${next.match_id}`), next.club as SummaryClub);
    if (!facts) {
      await giveUp("The score feed does not show this match as finished");
      return { state: "skipped", matchId: next.match_id };
    }

    // The match is marked as tried before the model is asked, so a run cut off halfway never sends it a second time.
    const { data: claimed, error: claimError } = await supabaseAdmin
      .from("match_summaries")
      .update({ attempted_at: iso(Date.now()) })
      .eq("match_id", next.match_id)
      .is("summary", null)
      .is("failed_reason", null)
      .is("attempted_at", null)
      .select("match_id");
    if (claimError) throw claimError;
    if (!claimed.length) return { state: "skipped", matchId: next.match_id };
    // A refusal before any writing began leaves the match to be tried once the pause is over.
    const release = () => supabaseAdmin.from("match_summaries").update({ attempted_at: null }).eq("match_id", next.match_id);

    try {
      const summary = await write(facts);
      const { error } = await supabaseAdmin.from("match_summaries").update({ summary, written_at: iso(Date.now()) }).eq("match_id", next.match_id);
      if (error) {
        await giveUp("The report could not be stored");
        return { state: "skipped", matchId: next.match_id };
      }
      if (job.paused_reason) await supabaseAdmin.from("summary_job").update({ paused_reason: null, resume_at: null }).eq("id", "summaries");
      return { state: "written", matchId: next.match_id };
    } catch (error) {
      if (error instanceof NoReport) {
        await giveUp(error.message);
        return { state: "skipped", matchId: next.match_id };
      }
      if (!(error instanceof GatewayError)) {
        await giveUp("The AI service did not answer");
        throw error;
      }
      console.error("Match summary call failed", JSON.stringify(error.toJSON()));
      if (error.remote?.code === "content_filter") {
        await giveUp("The AI service declined to write about this match");
        return { state: "skipped", matchId: next.match_id };
      }
      if (error instanceof RateLimitError) {
        await release();
        // The wait the service asks for is in milliseconds.
        await pause("The AI service is busy", now + Math.max(error.retryAfter ?? 0, 10 * MINUTE));
        return { state: "stopped" };
      }
      if (error instanceof PermissionDeniedError) {
        // A refusal by the model's provider is not tried again; one from the workspace's own settings is, a few times a day.
        await release();
        await pause("The AI service refused the request", error.remote?.provider ? null : now + PROBE_MS);
        return { state: "stopped" };
      }
      if (error instanceof PaymentRequiredError) {
        await release();
        await pause("The workspace is out of AI credits", now + PROBE_MS);
        return { state: "stopped" };
      }
      if (error instanceof AuthenticationError || error instanceof ConfigurationError || error instanceof RequestRejectedError) {
        await release();
        await pause("The AI service is not set up correctly", now + PROBE_MS);
        return { state: "stopped" };
      }
      // The call may have run and been charged: it is not sent a second time by itself.
      await giveUp("The AI service did not answer");
      return { state: "skipped", matchId: next.match_id };
    }
  } finally {
    await supabaseAdmin.from("summary_job").update({ lease_until: null }).eq("id", "summaries");
  }
}
