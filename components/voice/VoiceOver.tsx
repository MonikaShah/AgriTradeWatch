// components/voice/VoiceOver.tsx
// Speaker buttons that read text aloud in the app's current language.
//   <SpeakButton id="..." text="..." />          small round speaker icon
//   <SpeakableLabel style={...} speak="...">      a field label with a speaker icon
//   <VoiceGuideButton id="..." text={[...]} />    a "Listen" pill for a whole-screen guide
import React, { useCallback, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  TextStyle,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { useVoiceOver, stopSpeaking } from "@/hooks/useVoiceOver";

/** Stops any speech when the screen loses focus or closes. */
export const useStopSpeechOnBlur = () => {
  useFocusEffect(
    useCallback(() => {
      return () => stopSpeaking();
    }, [])
  );
  useEffect(() => () => stopSpeaking(), []);
};

interface SpeakButtonProps {
  id: string;
  text: string | string[];
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  id,
  text,
  color = "#7B1FA2",
  size = 20,
  style,
}) => {
  const { vo, speak, isSpeaking } = useVoiceOver();
  const speaking = isSpeaking(id);
  return (
    <TouchableOpacity
      onPress={() => speak(id, text)}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel={speaking ? vo.ui.stop : vo.ui.readAloud}
      style={[
        styles.iconButton,
        { borderColor: color },
        speaking && { backgroundColor: color },
        style,
      ]}
    >
      <Ionicons
        name={speaking ? "stop" : "volume-high"}
        size={size}
        color={speaking ? "#fff" : color}
      />
    </TouchableOpacity>
  );
};

interface SpeakableLabelProps {
  id: string;
  speak: string | string[];
  style?: StyleProp<TextStyle>;
  color?: string;
  /** Extra buttons shown before the speaker, e.g. a mic. */
  extra?: React.ReactNode;
  children: React.ReactNode;
}

/** A field label with a speaker button on its right. */
export const SpeakableLabel: React.FC<SpeakableLabelProps> = ({
  id,
  speak,
  style,
  color,
  extra,
  children,
}) => (
  <View style={styles.labelRow}>
    <Text style={[style, styles.labelText]}>{children}</Text>
    {extra ? <View style={styles.labelExtra}>{extra}</View> : null}
    <SpeakButton
      id={id}
      text={speak}
      size={18}
      style={styles.labelButton}
      {...(color ? { color } : {})}
    />
  </View>
);

interface VoiceGuideButtonProps {
  id: string;
  text: string | string[];
  color?: string;
  /** "light" for use on a coloured header, "solid" for a floating button. */
  variant?: "light" | "solid";
  style?: StyleProp<ViewStyle>;
}

/** A "Listen" pill that reads the whole screen guide. */
export const VoiceGuideButton: React.FC<VoiceGuideButtonProps> = ({
  id,
  text,
  color = "#7B1FA2",
  variant = "light",
  style,
}) => {
  const { vo, speak, isSpeaking } = useVoiceOver();
  useStopSpeechOnBlur();
  const speaking = isSpeaking(id);
  const solid = variant === "solid";
  const fg = solid ? "#fff" : color;
  return (
    <TouchableOpacity
      onPress={() => speak(id, text)}
      activeOpacity={0.8}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="button"
      accessibilityLabel={speaking ? vo.ui.stop : vo.ui.listen}
      style={[
        styles.pill,
        solid ? { backgroundColor: color } : styles.pillLight,
        style,
      ]}
    >
      <Ionicons name={speaking ? "stop-circle" : "volume-high"} size={22} color={fg} />
      <Text style={[styles.pillText, { color: fg }]}>
        {speaking ? vo.ui.stop : vo.ui.listen}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  labelText: {
    flex: 1,
    paddingRight: 8,
  },
  labelButton: {
    marginTop: -6,
  },
  labelExtra: {
    marginTop: -6,
    marginRight: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 22,
    gap: 6,
  },
  pillLight: {
    backgroundColor: "#fff",
  },
  pillText: {
    fontSize: 15,
    fontWeight: "700",
  },
});
