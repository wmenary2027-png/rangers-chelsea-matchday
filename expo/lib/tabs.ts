import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { useThemeColors } from "./theme";

interface Tab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

/** The app's places, most used first. Both tab layouts map over this list. Phones show five at most, so the squad, the history and the kits share Club. */
export const tabs: Tab[] = [
  { name: "index", title: "Fixtures", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "results", title: "Results", sf: { default: "soccerball", selected: "soccerball.inverse" }, md: "sports_soccer", web: "sports_soccer" },
  { name: "table", title: "Table", sf: { default: "list.number", selected: "list.number" }, md: "format_list_numbered", web: "format_list_numbered" },
  { name: "highlights", title: "Highlights", sf: { default: "play.rectangle", selected: "play.rectangle.fill" }, md: "smart_display", web: "smart_display" },
  { name: "club", title: "Club", sf: { default: "shield", selected: "shield.fill" }, md: "shield", web: "shield" },
];

/** The selected tab's color and its light tint for Android's pill, in the current appearance. */
export function useTabColors() {
  const c = useThemeColors();
  return { accent: c.primary, accentTint: c.secondary };
}
