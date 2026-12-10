// hooks/useSpeechToText.ts
// Speech-to-text: tap a mic, speak, and the words fill a form field.
// Uses expo-speech-recognition in the app's current language
// (en-IN, hi-IN, mr-IN). Only one mic listens at a time, app-wide.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  ExpoSpeechRecognitionModule,
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from "expo-speech-recognition";

import { useLanguage } from "@/context/language-provider";
import type { LanguageCode } from "@/locales";
import { speechInputText, SpeechInputText } from "@/locales/speechInput";
import { stopSpeaking } from "@/hooks/useVoiceOver";

const RECOGNITION_TAG: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

export interface ListenRequest {
  /** Called with the words heard so far, and again with the final words. */
  onText: (text: string, isFinal: boolean) => void;
  /** Words to help the recogniser, e.g. crop names. */
  hints?: string[];
}

type Session = ListenRequest & {
  id: string;
  lang: LanguageCode;
  tag: string;
  messages: SpeechInputText;
  gotFinal: boolean;
  retriedInHindi: boolean;
};

// ---------- shared state ----------
let session: Session | null = null;
let activeId: string | null = null;
const subscribers = new Set<() => void>();
const warned = new Set<string>();

const setActive = (id: string | null) => {
  activeId = id;
  subscribers.forEach((s) => s());
};
const subscribe = (s: () => void) => {
  subscribers.add(s);
  return () => {
    subscribers.delete(s);
  };
};
const getActive = () => activeId;

const tell = (messages: SpeechInputText, message: string) =>
  Alert.alert(messages.title, message, [{ text: messages.ok }]);

export const stopListening = () => {
  if (!session) return;
  session = null;
  setActive(null);
  try {
    ExpoSpeechRecognitionModule.abort();
  } catch {
    // not listening
  }
};

const startRecogniser = (s: Session) => {
  ExpoSpeechRecognitionModule.start({
    lang: s.tag,
    interimResults: true,
    continuous: false,
    maxAlternatives: 1,
    ...(s.hints && s.hints.length > 0 ? { contextualStrings: s.hints.slice(0, 100) } : {}),
  });
};

// ---------- native events (registered once) ----------
let listenersReady = false;
const ensureListeners = () => {
  if (listenersReady) return;
  listenersReady = true;

  ExpoSpeechRecognitionModule.addListener(
    "result",
    (event: ExpoSpeechRecognitionResultEvent) => {
      if (!session) return;
      const text = (event.results[0]?.transcript || "").trim();
      if (!text) return;
      if (event.isFinal) session.gotFinal = true;
      session.onText(text, event.isFinal);
    }
  );

  ExpoSpeechRecognitionModule.addListener(
    "error",
    (event: ExpoSpeechRecognitionErrorEvent) => {
      const s = session;
      if (!s) return;
      const { messages } = s;

      // Marathi recogniser missing: try once more in Hindi (same script).
      if (event.error === "language-not-supported" && s.lang === "mr" && !s.retriedInHindi) {
        s.retriedInHindi = true;
        s.tag = RECOGNITION_TAG.hi;
        if (!warned.has("mr-fallback")) {
          warned.add("mr-fallback");
          tell(messages, messages.marathiFallback);
        }
        setTimeout(() => {
          if (session === s) startRecogniser(s);
        }, 300);
        return;
      }

      session = null;
      setActive(null);
      switch (event.error) {
        case "aborted":
          return;
        case "no-speech":
        case "speech-timeout":
          tell(messages, messages.noSpeech);
          return;
        case "not-allowed":
          tell(messages, messages.permission);
          return;
        case "network":
          tell(messages, messages.network);
          return;
        case "busy":
          tell(messages, messages.busy);
          return;
        case "language-not-supported":
        case "service-not-allowed":
          tell(messages, messages.unavailable);
          return;
        default:
          tell(messages, messages.failed);
      }
    }
  );

  ExpoSpeechRecognitionModule.addListener("end", () => {
    // A retry in Hindi starts a new run; keep the session for that.
    if (session && session.retriedInHindi && !session.gotFinal) return;
    session = null;
    setActive(null);
  });
};

const startListening = async (
  id: string,
  lang: LanguageCode,
  messages: SpeechInputText,
  request: ListenRequest
) => {
  // Tapping the mic that is listening stops it.
  if (activeId === id) {
    try {
      ExpoSpeechRecognitionModule.stop(); // keeps what was heard so far
    } catch {
      stopListening();
    }
    return;
  }
  stopListening();
  stopSpeaking(); // don't let the voice-over talk into the mic

  try {
    ensureListeners();
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
      tell(messages, messages.unavailable);
      return;
    }
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permission.granted) {
      tell(messages, messages.permission);
      return;
    }
  } catch {
    tell(messages, messages.unavailable);
    return;
  }

  session = {
    ...request,
    id,
    lang,
    tag: RECOGNITION_TAG[lang],
    messages,
    gotFinal: false,
    retriedInHindi: false,
  };
  setActive(id);
  try {
    startRecogniser(session);
  } catch {
    session = null;
    setActive(null);
    tell(messages, messages.unavailable);
  }
};

/**
 * const stt = useSpeechToText();
 * stt.listen("variety", { onText: (text) => setVariety(text) });
 * stt.isListening("variety")
 */
export const useSpeechToText = () => {
  const { language } = useLanguage();
  const lang: LanguageCode = (language in speechInputText ? language : "en") as LanguageCode;
  const messages = speechInputText[lang];
  const current = useSyncExternalStore(subscribe, getActive, getActive);

  // Stop the mic when the screen loses focus or closes.
  useFocusEffect(
    useCallback(() => {
      return () => stopListening();
    }, [])
  );
  useEffect(() => () => stopListening(), []);

  const listen = useCallback(
    (id: string, request: ListenRequest) => {
      startListening(id, lang, messages, request);
    },
    [lang, messages]
  );

  const isListening = useCallback((id: string) => current === id, [current]);

  return { listen, stop: stopListening, isListening, messages, language: lang };
};
