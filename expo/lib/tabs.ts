import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { useThemeColors } from "./theme";

interface Tab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

/** The app's places, most used first. Both tab layouts map over this list. */
export const tabs: Tab[] = [
  { name: "index", title: "Fixtures", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "results", title: "Results", sf: { default: "soccerball", selected: "soccerball.inverse" }, md: "sports_soccer", web: "sports_soccer" },
  { name: "table", title: "Table", sf: { default: "list.number", selected: "list.number" }, md: "format_list_numbered", web: "format_list_numbered" },
  { name: "squad", title: "Squad", sf: { default: "person.3", selected: "person.3.fill" }, md: "groups", web: "groups" },
  { name: "history", title: "History", sf: { default: "book", selected: "book.fill" }, md: "menu_book", web: "menu_book" },
];

/** The selected tab's color and its light tint for Android's pill, in the current appearance. */
export function useTabColors() {
  const c = useThemeColors();
  return { accent: c.primary, accentTint: c.secondary };
}
