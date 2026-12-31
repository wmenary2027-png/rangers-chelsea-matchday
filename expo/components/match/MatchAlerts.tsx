import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { type Alert, audible, lineUpsNews, matchNews, reminderPlan, wantedKind } from "@/lib/alerts";
import { useTvMode } from "@/lib/device";
import { type ClubData, type ClubKey, clubKeys, clubs, fetchMatchDetail, type Match } from "@/lib/football";
import { success } from "@/lib/haptics";
import type { NotificationEvent } from "@/lib/os/notifications";
import { useClubData } from "@/lib/store";
import { notifications, useAlertKinds, useAlertsWanted, useMuted } from "@/lib/useAlerts";
import { pushActive, usePush } from "@/lib/usePush";

/** The match to watch for news: the one on now, the one just finished, or the next one. */
function watched(data: ClubData | undefined, id?: string): Match | undefined {
  if (!data) return undefined;
  if (data.live) return data.live;
  const known = id ? [...data.results, ...data.fixtures].find((m) => m.id === id) : undefined;
  return known ?? data.fixtures.find((m) => m.state === "scheduled");
}

// News is only news if the last look at the match was moments ago.
const RECENT_MS = 3 * 60_000;

function ActiveAlerts() {
  const wanted = useAlertsWanted();
  const muted = useMuted();
  const kinds = useAlertKinds();
  const rangers = useClubData("rangers").data;
  const chelsea = useClubData("chelsea").data;
  const toast = useToast();
  usePush();
  const [news, setNews] = useState<Alert[]>([]);
  const seen = useRef<Partial<Record<ClubKey, { match: Match; at: number }>>>({});
  const told = useRef(new Set<string>());

  const plan = useMemo(() => {
    const data = { rangers, chelsea };
    return clubKeys.flatMap((club) => (wanted[club] && kinds.reminder ? reminderPlan(data[club]?.fixtures ?? [], club, Date.now(), 10, muted) : []));
  }, [wanted, muted, kinds.reminder, rangers, chelsea]);

  notifications.useSchedule(
    plan.map((r) => ({ id: r.id, kind: "kickoff" as const, title: r.title, body: r.body, at: r.at, data: { club: r.club, matchId: r.matchId } })),
  );
  notifications.useSchedule(
    news.map((n) => ({ id: n.id, kind: "score" as const, title: n.title, body: n.body, at: new Date(Date.now() + 2000), data: { club: n.club, matchId: n.matchId } })),
    { scope: "live" },
  );

  const tell = (alert: Alert) => {
    if (told.current.has(alert.id) || !wantedKind(alert, kinds) || !audible(alert, muted)) return;
    told.current.add(alert.id);
    if (AppState.currentState === "active") {
      success();
      toast.show({ message: alert.title, symbol: alert.kind === "lineups" ? "person.2" : "soccerball", duration: 6000 });
    } else if (!pushActive()) {
      setNews((list) => [...list.slice(-4), alert]);
    }
  };
  const teller = useRef(tell);
  teller.current = tell;

  useEffect(() => {
    const data = { rangers, chelsea };
    for (const club of clubKeys) {
      const before = seen.current[club];
      const now = watched(data[club], before?.match.id);
      if (!now) continue;
      const fresh = before && Date.now() - before.at < RECENT_MS ? before.match : undefined;
      seen.current[club] = { match: now, at: Date.now() };
      if (!wanted[club]) continue;
      for (const alert of matchNews(fresh, now, club)) teller.current(alert);
    }
  }, [rangers, chelsea, wanted]);

  const nextRangers = rangers?.fixtures.find((m) => m.state === "scheduled");
  const nextChelsea = chelsea?.fixtures.find((m) => m.state === "scheduled");
  const upcoming = useRef<Partial<Record<ClubKey, Match>>>({});
  upcoming.current = { rangers: nextRangers, chelsea: nextChelsea };
  useEffect(() => {
    if (!kinds.lineups) return;
    const look = () => {
      for (const club of clubKeys) {
        const match = upcoming.current[club];
        if (!match || !wanted[club] || told.current.has(`${match.id}-xi`)) continue;
        const until = new Date(match.date).getTime() - Date.now();
        if (until <= 0 || until > 75 * 60_000) continue;
        fetchMatchDetail(match, clubs[club])
          .then((detail) => {
            if (detail.lineUps) teller.current(lineUpsNews(match, club));
          })
          .catch(() => {});
      }
    };
    look();
    const timer = setInterval(look, 3 * 60_000);
    return () => clearInterval(timer);
  }, [kinds.lineups, wanted, nextRangers?.id, nextChelsea?.id]);

  const open = (e: NotificationEvent) => {
    const { club, matchId } = e.data as { club?: string; matchId?: string };
    if ((club === "rangers" || club === "chelsea") && matchId) router.push(`/match/${club}/${matchId}`);
  };
  notifications.useAction("kickoff", open);
  notifications.useAction("score", open);

  return null;
}

/** Mounted once at the root. On TV mode, notifications stay completely off. */
export function MatchAlerts() {
  const isTv = useTvMode();
  if (isTv) return null;
  return <ActiveAlerts />;
}
