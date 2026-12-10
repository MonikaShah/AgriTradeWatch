// hooks/useVoiceOver.ts
// Spoken guidance (text-to-speech) in the app's current language, using
// expo-speech. One utterance plays at a time across the whole app: starting
// a new one stops the previous one, so every speaker button stays in sync.
import { useCallback, useSyncExternalStore } from "react";
import { Alert } from "react-native";
import * as Speech from "expo-speech";

import { useLanguage } from "@/context/language-provider";
import type { LanguageCode } from "@/locales";
import { voiceOverScripts, fillVoiceText, VoiceOverScript } from "@/locales/voiceover";

const SPEECH_TAG: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
};

// Slightly slower than normal so it is easy to follow.
const SPEECH_RATE = 0.9;

// ---------- shared "who is speaking" store ----------
let activeId: string | null = null;
let token = 0;
const listeners = new Set<() => void>();

const setActive = (id: string | null) => {
  activeId = id;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getActive = () => activeId;

export const stopSpeaking = () => {
  token += 1;
  Speech.stop().catch(() => {});
  if (activeId !== null) setActive(null);
};

// ---------- voice selection ----------
type ResolvedVoice = {
  language: string;
  voice?: string;
  // "ok": a matching voice is installed, or the phone does not list voices.
  // "hindi": Marathi is missing and a Hindi voice is used instead.
  // "missing": no usable voice is listed for this language.
  status: "ok" | "hindi" | "missing";
};

let voiceList: Speech.Voice[] | null = null;
const warned = new Set<string>();

const loadVoices = async (): Promise<Speech.Voice[]> => {
  if (voiceList && voiceList.length > 0) return voiceList;
  try {
    voiceList = await Speech.getAvailableVoicesAsync();
  } catch {
    voiceList = [];
  }
  return voiceList;
};

const normalise = (tag: string) => tag.replace("_", "-").toLowerCase();

const findVoice = (voices: Speech.Voice[], tag: string): Speech.Voice | undefined => {
  const wanted = normalise(tag);
  const base = wanted.split("-")[0];
  const exact = voices.filter((v) => normalise(v.language) === wanted);
  const sameBase = voices.filter((v) => normalise(v.language).split("-")[0] === base);
  const pool = exact.length > 0 ? exact : sameBase;
  if (pool.length === 0) return undefined;
  // Prefer the better quality voice when the phone offers one.
  return pool.find((v) => v.quality === Speech.VoiceQuality.Enhanced) || pool[0];
};

const resolveVoice = async (lang: LanguageCode): Promise<ResolvedVoice> => {
  const tag = SPEECH_TAG[lang];
  const voices = await loadVoices();
  // Some Android phones return an empty list even when voices exist.
  // In that case just ask for the language and let the phone decide.
  if (voices.length === 0) return { language: tag, status: "ok" };

  const match = findVoice(voices, tag);
  if (match) return { language: match.language, voice: match.identifier, status: "ok" };

  if (lang === "mr") {
    // Marathi is written in Devanagari, so a Hindi voice reads it well enough.
    const hindi = findVoice(voices, SPEECH_TAG.hi);
    if (hindi) return { language: hindi.language, voice: hindi.identifier, status: "hindi" };
  }
  return { language: tag, status: "missing" };
};

const showVoiceTip = (lang: LanguageCode, kind: "hindi" | "missing", script: VoiceOverScript) => {
  const key = `${lang}:${kind}`;
  if (warned.has(key)) return;
  warned.add(key);
  const message =
    kind === "hindi"
      ? script.ui.usingHindiVoice
      : fillVoiceText(script.ui.voiceMissing, { language: script.ui.languageName });
  Alert.alert(script.ui.voiceMissingTitle, message, [{ text: script.ui.ok }]);
};

// ---------- speaking ----------
const speakSegments = async (
  id: string,
  segments: string[],
  lang: LanguageCode,
  script: VoiceOverScript
) => {
  const parts = segments.map((s) => s.trim()).filter(Boolean);
  // Tapping the button that is already speaking stops it.
  if (activeId === id) {
    stopSpeaking();
    return;
  }
  stopSpeaking();
  if (parts.length === 0) return;

  const myToken = token;
  setActive(id);

  const resolved = await resolveVoice(lang);
  if (myToken !== token) return; // something else started or stop was pressed
  if (resolved.status !== "ok") showVoiceTip(lang, resolved.status, script);

  const finish = () => {
    if (myToken === token) setActive(null);
  };

  // expo-speech queues utterances, so each part plays after the one before.
  // Short parts also stay under Android's per-utterance length limit.
  parts.forEach((text, index) => {
    const isLast = index === parts.length - 1;
    Speech.speak(text, {
      language: resolved.language,
      ...(resolved.voice ? { voice: resolved.voice } : {}),
      rate: SPEECH_RATE,
      ...(isLast ? { onDone: finish } : {}),
      onStopped: finish,
      onError: () => {
        if (myToken !== token) return;
        stopSpeaking();
        showVoiceTip(lang, "missing", script);
      },
    });
  });
};

/**
 * const { vo, speak, stop, isSpeaking } = useVoiceOver();
 * speak("produce-guide", [vo.addProduce.intro, vo.addProduce.commodity]);
 */
export const useVoiceOver = () => {
  const { language } = useLanguage();
  const lang: LanguageCode = (language in voiceOverScripts ? language : "en") as LanguageCode;
  const vo = voiceOverScripts[lang];
  const current = useSyncExternalStore(subscribe, getActive, getActive);

  const speak = useCallback(
    (id: string, text: string | string[]) => {
      speakSegments(id, Array.isArray(text) ? text : [text], lang, vo);
    },
    [lang, vo]
  );

  const isSpeaking = useCallback((id: string) => current === id, [current]);

  return { vo, language: lang, speak, stop: stopSpeaking, isSpeaking, fill: fillVoiceText };
};
