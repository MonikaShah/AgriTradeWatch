// components/assistant/AssistantFab.tsx
// Floating "Ask MandiGo" button that opens the assistant chat.
import React from "react";
import { TouchableOpacity, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useLanguage } from "@/context/language-provider";
import { assistantText } from "@/locales/assistant";

interface Props {
  style?: StyleProp<ViewStyle>;
}

const AssistantFab: React.FC<Props> = ({ style }) => {
  const navigation = useNavigation<any>();
  const { language } = useLanguage();
  const text = assistantText[language] || assistantText.en;

  return (
    <TouchableOpacity
      style={[styles.fab, style]}
      onPress={() => navigation.navigate("assistant")}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={text.fabLabel}
      testID="assistant-fab"
    >
      <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
      <Text style={styles.label}>{text.fabLabel}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: 16,
    bottom: 100, // above the tab bar (85 high)
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#2E7D32",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  label: { color: "#fff", fontSize: 15, fontWeight: "700" },
});

export default AssistantFab;
