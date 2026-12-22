// app/assistant.tsx
// MandiGo Assistant: a chat screen. The user types or speaks, and the
// assistant answers prices, opens screens, or fills a form for them.
//   "what is onion price today in vashi apmc" -> answers with the APMC rate
//   "open map"                                -> opens the price map
//   "add onion price Rs 20 for me"            -> opens Add Crop Data, filled in
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useGlobal } from "@/context/global-provider";
import { useLanguage } from "@/context/language-provider";
import { useCommodities } from "@/hooks/useCommodities";
import { useSpeechToText } from "@/hooks/useSpeechToText";
import { useVoiceOver } from "@/hooks/useVoiceOver";
import { translations, LanguageCode } from "@/locales";
import { assistantText, fillText, AssistantText } from "@/locales/assistant";
import { COMMODITIES } from "@/constants/appConstants";
import { nearestMarket, ApmcMarket, NEAR_MARKET_KM } from "@/constants/apmcMarkets";
import { parseAssistantMessage, AssistantScreen, AssistantIntent } from "@/utils/assistantParser";
import { getApmcPrice, getCommunityPrice } from "@/services/assistant-service";

const GREEN = "#2E7D32";
const LIGHT_GREEN = "#E8F5E9";
const MIC_ID = "assistant-mic";
const SPEAK_ID = "assistant-reply";

type ActionKey = "map" | "stats";

interface ChatMessage {
  id: string;
  from: "user" | "bot";
  text: string;
  loading?: boolean;
  actions?: ActionKey[];
}

let messageCounter = 0;
const newId = () => `m${Date.now()}_${messageCounter++}`;

const formatRupees = (value: number) =>
  Math.round(value * 100) / 100 >= 1000
    ? Math.round(value).toLocaleString("en-IN")
    : String(Math.round(value * 100) / 100);

/** Crop name in the app language: "Onion" -> "प्याज". */
const cropName = (english: string, lang: LanguageCode) => {
  const key = `crop${english.replace(/[^A-Za-z]/g, "")}`;
  const local = (translations[lang] as any)?.crops?.[key] as string | undefined;
  return ((local || english).split("(")[0] || english).trim();
};

/** Where each assistant screen lives in the app's navigator. */
const goTo = (navigation: any, screen: AssistantScreen, params?: Record<string, unknown>) => {
  const tab = (name: string) => navigation.navigate("Main", { screen: name, params });
  switch (screen) {
    case "home":
      return tab("Home");
    case "map":
      return tab("Map");
    case "stats":
      return tab("Stats");
    case "crops":
      return tab("Crops");
    case "profile":
      return tab("Profile");
    case "damage":
      return navigation.navigate("damage-crop");
    case "thela":
      return navigation.navigate("digital-thela", params);
    case "fodder":
      return navigation.navigate("digital-thela", { assistantCategory: "fodder" });
    case "addProduce":
      return navigation.navigate("add-produce", params);
    case "addFodder":
      return navigation.navigate("add-fodder");
    case "fodderCart":
      return navigation.navigate("fodder-cart");
  }
};

const SELLER_ONLY: AssistantScreen[] = ["addProduce", "addFodder"];

const AssistantScreenView: React.FC = () => {
  const navigation = useNavigation<any>();
  const { language, setLanguage } = useLanguage();
  const lang: LanguageCode = (language in assistantText ? language : "en") as LanguageCode;
  const text: AssistantText = assistantText[lang];
  const { currentLocation, userRole } = useGlobal();
  const { commodities } = useCommodities();
  const stt = useSpeechToText();
  const voice = useVoiceOver();

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: newId(), from: "bot", text: assistantText[lang].welcome },
  ]);
  const [input, setInput] = useState("");
  const [readAloud, setReadAloud] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const spokenRef = useRef(false); // last question was spoken, so speak the answer

  const commodityNames = useMemo(() => {
    const names = new Set<string>(COMMODITIES);
    (commodities || []).forEach((c: { value?: string }) => c?.value && names.add(c.value));
    return Array.from(names);
  }, [commodities]);

  const canSell = userRole === "farmer" || userRole === "retailer";

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(timer);
  }, [messages]);

  const addBot = useCallback(
    (reply: string, actions?: ActionKey[]) => {
      const message: ChatMessage = { id: newId(), from: "bot", text: reply };
      if (actions) message.actions = actions;
      setMessages((list) => [...list, message]);
      if (readAloud || spokenRef.current) voice.speak(SPEAK_ID, reply.replace(/[•\n]+/g, ". "));
    },
    [readAloud, voice]
  );

  // ---------- answers ----------
  const answerPrice = useCallback(
    async (commodity: string | null, market: ApmcMarket | null) => {
      if (!commodity) {
        addBot(text.askCommodity);
        return;
      }
      const name = cropName(commodity, lang);

      // Which market? The one named, else the APMC nearest the user.
      let apmc = market;
      if (!apmc && currentLocation) {
        const near = nearestMarket(currentLocation.latitude, currentLocation.longitude);
        if (near.km <= 60) apmc = near.market;
      }
      if (!apmc && !currentLocation) {
        addBot(text.noLocation, ["map"]);
        return;
      }

      const loadingId = newId();
      setMessages((list) => [...list, { id: loadingId, from: "bot", text: text.thinking, loading: true }]);

      const centre = market
        ? { lat: market.lat, lng: market.lng, place: market.name }
        : currentLocation
        ? { lat: currentLocation.latitude, lng: currentLocation.longitude, place: text.communityNearYou }
        : { lat: apmc!.lat, lng: apmc!.lng, place: apmc!.name };

      const [apmcPrice, community] = await Promise.all([
        apmc ? getApmcPrice(commodity, apmc) : Promise.resolve(null),
        getCommunityPrice(commodity, centre.lat, centre.lng, NEAR_MARKET_KM).catch(() => null),
      ]);

      const lines: string[] = [];
      if (apmcPrice && apmcPrice.modalPrice > 0) {
        lines.push(
          fillText(text.apmcPrice, {
            commodity: name,
            market: apmcPrice.market,
            date: apmcPrice.arrivalDate,
            modal: formatRupees(apmcPrice.modalPrice),
            perKg: formatRupees(apmcPrice.modalPrice / 100),
          })
        );
        if (apmcPrice.minPrice > 0 && apmcPrice.maxPrice > 0) {
          lines.push(
            fillText(text.apmcRange, {
              min: formatRupees(apmcPrice.minPrice),
              max: formatRupees(apmcPrice.maxPrice),
            })
          );
        }
      } else if (market) {
        lines.push(fillText(text.apmcMissing, { market: market.name }));
      }

      if (community) {
        if (lines.length) lines.push("");
        lines.push(fillText(text.communityHeader, { place: centre.place, days: community.days }));
        if (community.sellingAvg !== null) {
          lines.push(
            "• " +
              fillText(text.communitySelling, {
                price: formatRupees(community.sellingAvg),
                unit: community.unit,
                count: community.sellingCount,
              })
          );
        }
        if (community.buyingAvg !== null) {
          lines.push(
            "• " +
              fillText(text.communityBuying, {
                price: formatRupees(community.buyingAvg),
                unit: community.unit,
                count: community.buyingCount,
              })
          );
        }
      }

      const found = (apmcPrice && apmcPrice.modalPrice > 0) || community;
      if (!found) {
        if (lines.length) lines.push("");
        lines.push(fillText(text.noPrice, { commodity: name, place: centre.place }));
      }

      setMessages((list) => list.filter((m) => m.id !== loadingId));
      addBot(lines.join("\n"), ["map", "stats"]);
    },
    [addBot, currentLocation, lang, text]
  );

  const handleIntent = useCallback(
    async (intent: AssistantIntent) => {
      switch (intent.type) {
        case "price":
          await answerPrice(intent.commodity, intent.market);
          return;

        case "navigate": {
          if (SELLER_ONLY.includes(intent.screen) && !canSell) {
            addBot(text.sellNotAllowed);
            return;
          }
          addBot(fillText(text.opening, { screen: text.screens[intent.screen] }));
          setTimeout(() => goTo(navigation, intent.screen), 400);
          return;
        }

        case "addPrice": {
          if (!intent.commodity) {
            addBot(text.addPriceAskCommodity);
            return;
          }
          const name = cropName(intent.commodity, lang);
          const unit = intent.unit || "Kg";
          addBot(
            intent.price
              ? fillText(text.addPriceDone, { commodity: name, price: ` ₹${intent.price}/${unit}` })
              : fillText(text.addPriceNoPrice, { commodity: name })
          );
          setTimeout(
            () =>
              goTo(navigation, "crops", {
                assistantPrefill: {
                  commodity: intent.commodity,
                  price: intent.price,
                  quantity: intent.quantity,
                  unit: intent.unit,
                  reportingAs: intent.role,
                  stamp: Date.now(),
                },
              }),
            600
          );
          return;
        }

        case "sell": {
          if (!canSell) {
            addBot(text.sellNotAllowed);
            return;
          }
          const name = intent.commodity ? cropName(intent.commodity, lang) : "";
          addBot(fillText(text.sellDone, { commodity: name }));
          setTimeout(
            () =>
              goTo(navigation, "addProduce", {
                assistantPrefill: {
                  commodity: intent.commodity,
                  price: intent.price,
                  quantity: intent.quantity,
                  unit: intent.unit,
                  stamp: Date.now(),
                },
              }),
            600
          );
          return;
        }

        case "language":
          await setLanguage(intent.language);
          setMessages((list) => [
            ...list,
            {
              id: newId(),
              from: "bot",
              text: fillText(assistantText[intent.language].languageDone, {
                language: assistantText[intent.language].languageNames[intent.language],
              }),
            },
          ]);
          return;

        case "greeting":
          addBot(text.greeting);
          return;
        case "help":
          addBot(text.help);
          return;
        default:
          addBot(text.unknown);
      }
    },
    [addBot, answerPrice, canSell, lang, navigation, setLanguage, text]
  );

  const send = useCallback(
    (raw: string, spoken = false) => {
      const message = raw.trim();
      if (!message) return;
      spokenRef.current = spoken;
      voice.stop();
      setInput("");
      setMessages((list) => [...list, { id: newId(), from: "user", text: message }]);
      handleIntent(parseAssistantMessage(message, commodityNames));
    },
    [commodityNames, handleIntent, voice]
  );

  const onMic = useCallback(() => {
    stt.listen(MIC_ID, {
      hints: commodityNames,
      onText: (heard, isFinal) => {
        setInput(heard);
        if (isFinal) send(heard, true);
      },
    });
  }, [commodityNames, send, stt]);

  const runAction = useCallback(
    (action: ActionKey) => goTo(navigation, action === "map" ? "map" : "stats"),
    [navigation]
  );

  const listening = stt.isListening(MIC_ID);
  const showSuggestions = messages.filter((m) => m.from === "user").length === 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <View style={styles.topBar}>
        <Text style={styles.topBarText} numberOfLines={1}>
          {readAloud ? text.speakOff : text.speakOn}
        </Text>
        <TouchableOpacity
          onPress={() => {
            if (readAloud) voice.stop();
            setReadAloud((v) => !v);
          }}
          accessibilityRole="button"
          accessibilityLabel={readAloud ? text.speakOff : text.speakOn}
          style={styles.iconButton}
        >
          <Ionicons name={readAloud ? "volume-high" : "volume-mute"} size={22} color={GREEN} />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m) => (
          <View
            key={m.id}
            style={[styles.bubble, m.from === "user" ? styles.userBubble : styles.botBubble]}
          >
            {m.loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={GREEN} />
                <Text style={styles.botText}>{m.text}</Text>
              </View>
            ) : (
              <Text style={m.from === "user" ? styles.userText : styles.botText}>{m.text}</Text>
            )}
            {m.actions && m.actions.length > 0 && (
              <View style={styles.actionRow}>
                {m.actions.map((a) => (
                  <TouchableOpacity
                    key={a}
                    style={styles.actionButton}
                    onPress={() => runAction(a)}
                    accessibilityRole="button"
                  >
                    <Ionicons name={a === "map" ? "map-outline" : "analytics-outline"} size={16} color={GREEN} />
                    <Text style={styles.actionText}>{a === "map" ? text.openMap : text.openStats}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))}

        {showSuggestions && (
          <View style={styles.suggestions}>
            {text.suggestions.map((s) => (
              <TouchableOpacity key={s} style={styles.chip} onPress={() => send(s)} accessibilityRole="button">
                <Text style={styles.chipText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.inputRow}>
        <TouchableOpacity
          onPress={onMic}
          style={[styles.roundButton, listening && styles.micActive]}
          accessibilityRole="button"
          accessibilityLabel={listening ? stt.messages.stopListening : stt.messages.speakToFill}
        >
          <Ionicons name={listening ? "stop" : "mic"} size={22} color={listening ? "#fff" : GREEN} />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder={text.placeholder}
          placeholderTextColor="#9E9E9E"
          returnKeyType="send"
          onSubmitEditing={() => send(input)}
          multiline={false}
        />
        <TouchableOpacity
          onPress={() => send(input)}
          style={[styles.roundButton, styles.sendButton, !input.trim() && styles.sendDisabled]}
          disabled={!input.trim()}
          accessibilityRole="button"
          accessibilityLabel={text.send}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7F5" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  topBarText: { flex: 1, fontSize: 14, color: "#616161" },
  iconButton: { padding: 6 },
  list: { flex: 1 },
  listContent: { padding: 12, paddingBottom: 24 },
  bubble: { maxWidth: "88%", borderRadius: 14, padding: 12, marginVertical: 4 },
  botBubble: { alignSelf: "flex-start", backgroundColor: "#fff", borderWidth: 1, borderColor: "#E0E0E0" },
  userBubble: { alignSelf: "flex-end", backgroundColor: GREEN },
  botText: { fontSize: 15, color: "#212121", lineHeight: 22 },
  userText: { fontSize: 15, color: "#fff", lineHeight: 22 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: LIGHT_GREEN,
  },
  actionText: { fontSize: 13, color: GREEN, fontWeight: "600" },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: GREEN,
    backgroundColor: "#fff",
  },
  chipText: { fontSize: 14, color: GREEN },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  input: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    backgroundColor: "#F1F3F1",
    fontSize: 15,
    color: "#212121",
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LIGHT_GREEN,
  },
  micActive: { backgroundColor: "#E53935" },
  sendButton: { backgroundColor: GREEN },
  sendDisabled: { opacity: 0.4 },
});

export default AssistantScreenView;
