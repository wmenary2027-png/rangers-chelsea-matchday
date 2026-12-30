import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#ffffff",
    foreground: "#0b1220",
    card: "#f3f5f9",
    cardForeground: "#0b1220",
    primary: "#1b458f",
    primaryForeground: "#ffffff",
    focus: "#ffb300",
    secondary: "#eceff4",
    secondaryForeground: "#0b1220",
    muted: "#eceff4",
    mutedForeground: "#566074",
    destructive: "#c8102e",
    destructiveForeground: "#ffffff",
    border: "#e3e6ec",
    input: "#eceff4",
  },
  dark: {
    background: "#090e1a",
    foreground: "#f4f6fb",
    card: "#131a2b",
    cardForeground: "#f4f6fb",
    primary: "#8fb2ff",
    primaryForeground: "#06122b",
    focus: "#ffb300",
    secondary: "#1c2438",
    secondaryForeground: "#f4f6fb",
    muted: "#1c2438",
    mutedForeground: "#9aa5bc",
    destructive: "#ff5a6a",
    destructiveForeground: "#1a0005",
    border: "#262f45",
    input: "#1c2438",
  },
} as const;

// The idea: a pocket fixture card for two clubs that fills itself in. Blue cover, white inside, condensed lettering.
// The cover band wears the selected club's own blue in both appearances; everything on it is white or a tint of it.
export const cover = {
  rangers: "#1b458f",
  chelsea: "#034694",
  ink: "#ffffff",
  inkMuted: "#cfdcf7",
  fill: "#ffffff24",
  crest: "#ffffff",
  live: "#ff5a6a",
  // Behind the play mark on a video's picture.
  scrim: "#000000a6",
} as const;

// Barlow Condensed, loaded in app/_layout.tsx: team names, kick-off times, scores and table figures.
export const fonts = { display: "BarlowCondensed_700Bold", displayMedium: "BarlowCondensed_600SemiBold" } as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
