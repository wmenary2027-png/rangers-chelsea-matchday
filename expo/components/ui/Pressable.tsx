import { type Ref, useState } from "react";
import { Platform, Pressable as NativePressable, type PressableProps, StyleSheet, View } from "react-native";

import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

type Props = PressableProps & { ref?: Ref<View>; className?: string };

/**
 * The app's tappable. With a remote or a keyboard there is no finger on the screen, so whatever is selected wears a
 * bright ring; touch never shows it. Use this everywhere in place of react-native's own Pressable.
 */
export function Pressable({ children, onFocus, onBlur, ...rest }: Props) {
  const tv = useTvMode();
  const c = useThemeColors();
  const [focused, setFocused] = useState(false);
  const shown = focused && (tv || Platform.OS === "android");
  const ring = shown ? (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: c.focus, borderRadius: 10 }]} />
  ) : null;
  return (
    <NativePressable
      {...rest}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
    >
      {typeof children === "function" ? (
        (s) => (
          <>
            {children(s)}
            {ring}
          </>
        )
      ) : (
        <>
          {children}
          {ring}
        </>
      )}
    </NativePressable>
  );
}
