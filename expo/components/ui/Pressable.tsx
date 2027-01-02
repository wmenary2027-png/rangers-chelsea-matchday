import { type Ref } from "react";
import { Platform, Pressable as NativePressable, type PressableProps, StyleSheet, View } from "react-native";

import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

type Props = PressableProps & { ref?: Ref<View>; className?: string };

/**
 * Native-driven focusable pressable.
 * Uses React Native's focus state for the ring so remote moves don't trigger a React re-render.
 * Keeps Fire Stick D-pad navigation responsive.
 */
export function Pressable({ children, style, onFocus, onBlur, ...rest }: Props) {
  const tv = useTvMode();
  const c = useThemeColors();
  const isTv = tv || Platform.OS === "android";

  return (
    <NativePressable
      {...rest}
      style={style}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {(state) => {
        const ring =
          isTv && state.focused ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { borderWidth: 3, borderColor: c.focus || "#f59e0b", borderRadius: 10, zIndex: 999 },
              ]}
            />
          ) : null;

        return (
          <>
            {typeof children === "function" ? children(state) : children}
            {ring}
          </>
        );
      }}
    </NativePressable>
  );
}
