// components/voice/SpeechInput.tsx
// Mic buttons for speech-to-text.
//   right={micIcon(stt, "variety", { onText: ... })}   inside a react-native-paper TextInput
//   <MicButton id="commodity" onText={...} />          next to a picker label
import React from "react";
import { Alert, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { TextInput } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";

import { useSpeechToText, ListenRequest } from "@/hooks/useSpeechToText";
import { spokenNumber } from "@/utils/speechMatch";

type SpeechToText = ReturnType<typeof useSpeechToText>;

const LISTENING_COLOR = "#E53935";

/**
 * A mic icon for the right side of a react-native-paper TextInput.
 * Returned as a plain <TextInput.Icon> so Paper lays it out as an icon.
 */
export const micIcon = (
  stt: SpeechToText,
  id: string,
  request: ListenRequest,
  color = "#7B1FA2"
) => {
  const listening = stt.isListening(id);
  return (
    <TextInput.Icon
      icon={listening ? "stop-circle" : "microphone"}
      color={listening ? LISTENING_COLOR : color}
      onPress={() => stt.listen(id, request)}
      accessibilityLabel={listening ? stt.messages.stopListening : stt.messages.speakToFill}
      forceTextInputFocus={false}
    />
  );
};

/** Speech for a text box: replaces the box with what was said. */
export const replaceWith = (set: (value: string) => void): ListenRequest => ({
  onText: (text) => set(text),
});

/** Speech for a long text box: adds what was said after the current text. */
export const appendTo = (current: string, set: (value: string) => void): ListenRequest => {
  const base = current.trim();
  return {
    onText: (text) => set(base ? `${base} ${text}` : text),
  };
};

/** Speech for a number box: keeps only the number that was said. */
export const numberInto = (
  set: (value: string) => void,
  clean: (value: string) => string = (v) => v
): ListenRequest => ({
  onText: (text, isFinal) => {
    const value = spokenNumber(text);
    if (value) set(clean(value));
    else if (isFinal) set("");
  },
});

interface MicButtonProps {
  id: string;
  /**
   * Called with the final words heard. Return true if they matched an
   * option; on false the user is told to pick from the list.
   */
  pick: (spoken: string) => boolean;
  hints?: string[];
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** A round mic button, for choosing from a picker by speaking. */
export const MicButton: React.FC<MicButtonProps> = ({
  id,
  pick,
  hints,
  color = "#7B1FA2",
  style,
}) => {
  const stt = useSpeechToText();
  const listening = stt.isListening(id);
  const tint = listening ? LISTENING_COLOR : color;
  const request: ListenRequest = {
    onText: (text, isFinal) => {
      if (!isFinal) return;
      if (!pick(text)) {
        Alert.alert(stt.messages.title, stt.messages.noMatch.replace("{{text}}", text), [
          { text: stt.messages.ok },
        ]);
      }
    },
    ...(hints ? { hints } : {}),
  };
  return (
    <TouchableOpacity
      onPress={() => stt.listen(id, request)}
      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      accessibilityRole="button"
      accessibilityLabel={listening ? stt.messages.stopListening : stt.messages.speakToFill}
      style={[
        styles.button,
        { borderColor: tint },
        listening && { backgroundColor: tint },
        style,
      ]}
    >
      <Ionicons name={listening ? "stop" : "mic"} size={18} color={listening ? "#fff" : tint} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
});
