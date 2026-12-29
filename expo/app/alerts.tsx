import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Toggle } from "@/components/native";
import { Text } from "@/components/ui/Text";
import { alertKinds, kindLabels } from "@/lib/alerts";
import { clubKeys, clubs } from "@/lib/football";
import { readable } from "@/lib/layout";
import { setAlertKind, setAlerts, useAlertKinds, useAlertsWanted } from "@/lib/useAlerts";

/** Which moments of a match the phone is told about. The clubs are switched on from the Fixtures screen. */
export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const kinds = useAlertKinds();
  const wanted = useAlertsWanted();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
    >
      <View style={readable} className="gap-item px-margin pt-inset">
        <Text accessibilityRole="header" className="pt-stack text-[17px] font-semibold leading-[22px]">
          Tell me about
        </Text>
        {alertKinds.map((kind) => (
          <Toggle
            key={kind}
            label={kindLabels[kind].label}
            detail={kindLabels[kind].detail}
            value={kinds[kind]}
            onChange={(on) => setAlertKind(kind, on)}
          />
        ))}
        <Text accessibilityRole="header" className="pt-group text-[17px] font-semibold leading-[22px]">
          For these clubs
        </Text>
        {clubKeys.map((club) => (
          <Toggle key={club} label={clubs[club].name} value={wanted[club]} onChange={(on) => setAlerts(club, on)} />
        ))}
        <Text className="pt-stack text-[13px] leading-[18px] text-muted-foreground">
          Only Rangers' and Chelsea's own matches send alerts. Other teams' scores never do. To silence one match, open it and
          mute it.
        </Text>
      </View>
    </ScrollView>
  );
}
