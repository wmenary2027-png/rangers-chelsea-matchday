import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { useThemeColors } from "./theme";

interface Tab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

/** The app's places, most used first. Rangers & Chelsea stay front and centre on Matches. */
export const tabs: Tab[] = [
  { name: "index", title: "Matches", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "highlights", title: "Highlights", sf: { default: "play.rectangle", selected: "play.rectangle.fill" }, md: "smart_display", web: "smart_display" },
  { name: "live", title: "Live", sf: { default: "tv", selected: "tv.fill" }, md: "tv", web: "tv" },
  { name: "leagues", title: "Leagues", sf: { default: "globe", selected: "globe" }, md: "public", web: "public" },
  { name: "club", title: "Club", sf: { default: "shield", selected: "shield.fill" }, md: "shield", web: "shield" },
];

/** The selected tab's color and its light tint for Android's pill, in the current appearance. */
export function useTabColors() {
  const c = useThemeColors();
  return { accent: c.primary, accentTint: c.secondary };
}
