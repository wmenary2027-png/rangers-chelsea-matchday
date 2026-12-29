import { useState } from "react";
import { View } from "react-native";

import { HistorySection } from "@/components/club/HistorySection";
import { KitsSection } from "@/components/club/KitsSection";
import { SquadSection } from "@/components/club/SquadSection";
import { SegmentedControl } from "@/components/native";

type Section = "squad" | "history" | "kits";

const sections: { value: Section; label: string }[] = [
  { value: "squad", label: "Squad" },
  { value: "history", label: "History" },
  { value: "kits", label: "Kits" },
];

/** The club itself: who plays for it, what it has won, and what it has worn. */
export default function ClubTab() {
  const [section, setSection] = useState<Section>("squad");
  const above = (
    <View className="px-margin pt-inset">
      <SegmentedControl options={sections} value={section} onChange={setSection} />
    </View>
  );
  if (section === "history") return <HistorySection above={above} />;
  if (section === "kits") return <KitsSection above={above} />;
  return <SquadSection above={above} />;
}
