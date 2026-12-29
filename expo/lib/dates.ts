const DAY = 24 * 60 * 60_000;

export function dayNumber(iso: string): string {
  return String(new Date(iso).getDate());
}

export function monthShort(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { month: "short" });
}

/** Kick-off in the phone's own time zone, such as 19:45. */
export function kickOff(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Such as Wed 30 Dec. */
export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** How far off a kick-off is, in the words a fan would use. */
export function untilKickOff(iso: string, now: number): string {
  const at = new Date(iso).getTime();
  const days = Math.round((startOfDay(at) - startOfDay(now)) / DAY);
  if (at <= now) return "Kicking off";
  if (days === 0) {
    const minutes = Math.round((at - now) / 60_000);
    if (minutes < 60) return `Kicks off in ${minutes} min`;
    return `Today, in ${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
  }
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function clockTime(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** How long ago something was published, in a fan's words. */
export function ago(iso: string, now: number): string {
  const at = new Date(iso).getTime();
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 60) return minutes <= 1 ? "Just now" : `${minutes} min ago`;
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (days === 0 || minutes < 6 * 60) return `${Math.floor(minutes / 60)} hr ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return shortDate(iso);
}
