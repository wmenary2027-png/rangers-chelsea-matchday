import { type Ref, useState } from "react";
import { Platform, Pressable as NativePressable, type PressableProps, StyleSheet, View, type ViewInstance } from "react-native";

import { useTvMode } from "@/lib/device";
import { useThemeColors } from "@/lib/theme";

type Props = PressableProps & { ref?: Ref<ViewInstance>; className?: string };

/**
 * A pressable that shows the amber ring while the remote's selection is on it.
 * Android reports focus only through onFocus and onBlur (the press state carries no `focused`),
 * so the ring is kept in state here; only the control gaining or losing focus re-renders.
 */
export function Pressable({ children, onFocus, onBlur, ...rest }: Props) {
  const tv = useTvMode();
  const c = useThemeColors();
  const rings = tv || Platform.OS === "android";
  const [focused, setFocused] = useState(false);

  return (
    <NativePressable
      {...rest}
      onFocus={(e) => {
        if (rings) setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        if (rings) setFocused(false);
        onBlur?.(e);
      }}
    >
      {(state) => (
        <>
          {typeof children === "function" ? children(state) : children}
          {rings && focused ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: c.focus, borderRadius: 12, zIndex: 999 }]}
            />
          ) : null}
        </>
      )}
    </NativePressable>
  );
}
