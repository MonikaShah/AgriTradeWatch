// locales/assistant.ts
// Text for the MandiGo Assistant (chat) in English, Hindi and Marathi.
// Kept separate from en.ts / hi.ts / mr.ts. {{name}} parts are filled in by the app.
import type { LanguageCode } from "./index";
import type { AssistantScreen } from "@/utils/assistantParser";

export interface AssistantText {
  title: string;
  fabLabel: string;
  welcome: string;
  placeholder: string;
  send: string;
  suggestions: string[];
  thinking: string;
  askCommodity: string;
  apmcPrice: string;
  apmcRange: string;
  apmcMissing: string;
  communityHeader: string;
  communityNearYou: string;
  communitySelling: string;
  communityBuying: string;
  noPrice: string;
  noLocation: string;
  opening: string;
  addPriceDone: string;
  addPriceNoPrice: string;
  addPriceAskCommodity: string;
  sellDone: string;
  sellNotAllowed: string;
  languageDone: string;
  greeting: string;
  help: string;
  unknown: string;
  openMap: string;
  openStats: string;
  speakOn: string;
  speakOff: string;
  languageNames: Record<LanguageCode, string>;
  screens: Record<AssistantScreen, string>;
}

const en: AssistantText = {
  title: "MandiGo Assistant",
  fabLabel: "Ask MandiGo",
  welcome:
    "Namaste! Ask me a crop price, or tell me what to do. You can type or tap the mic and speak.",
  placeholder: "Ask a price or say what to do…",
  send: "Send",
  suggestions: [
    "Onion price in Vashi APMC",
    "Open map",
    "Add onion price ₹20",
    "Report crop damage",
  ],
  thinking: "Checking prices…",
  askCommodity: "Which crop? For example: \"onion price in Vashi APMC\".",
  apmcPrice: "{{commodity}} at {{market}} ({{date}}): ₹{{modal}} per quintal, about ₹{{perKg}} per kg.",
  apmcRange: "Range today: ₹{{min}} to ₹{{max}} per quintal.",
  apmcMissing: "I couldn't get the APMC rate for {{market}} right now.",
  communityHeader: "MandiGo users near {{place}}, last {{days}} days:",
  communityNearYou: "you",
  communitySelling: "Selling: ₹{{price}} per {{unit}} ({{count}} reports)",
  communityBuying: "Buying: ₹{{price}} per {{unit}} ({{count}} reports)",
  noPrice: "I couldn't find a recent price for {{commodity}} near {{place}}. The price map shows all reports.",
  noLocation: "Turn on location so I can find prices near you, or name a market, like \"onion price in Pune\".",
  opening: "Opening {{screen}}…",
  addPriceDone:
    "I filled {{commodity}}{{price}} in Add Crop Data. Check the quantity and tap Submit.",
  addPriceNoPrice: "I selected {{commodity}} in Add Crop Data. Enter the price and quantity, then tap Submit.",
  addPriceAskCommodity: "Which crop? Say for example: \"add onion price ₹20\".",
  sellDone: "I filled {{commodity}} in Add Produce. Add the remaining details and submit.",
  sellNotAllowed: "Only farmer and retailer accounts can sell on Digital Thela. You can still browse it: say \"open digital thela\".",
  languageDone: "Okay, the app is now in {{language}}.",
  greeting: "Namaste! How can I help? Ask a crop price, or say \"open map\".",
  help:
    "I can:\n• Tell prices: \"onion price in Vashi APMC\", \"tomato rate\"\n• Open screens: \"open map\", \"show stats\", \"open digital thela\", \"report damage\"\n• Fill forms: \"add onion price ₹20\", \"sell 50 kg tomato at ₹30\"\n• Change language: \"switch to Marathi\"",
  unknown: "Sorry, I didn't get that. Try \"onion price in Vashi\", \"open map\" or \"add onion price ₹20\".",
  openMap: "Open price map",
  openStats: "See price trend",
  speakOn: "Read answers aloud",
  speakOff: "Stop reading answers aloud",
  languageNames: { en: "English", hi: "Hindi", mr: "Marathi" },
  screens: {
    home: "Home",
    map: "the price map",
    stats: "Stats",
    crops: "Add Crop Data",
    profile: "your profile",
    damage: "Report Crop Damage",
    thela: "Digital Thela",
    addProduce: "Add Produce",
    fodder: "the fodder market",
    addFodder: "Add Fodder",
    fodderCart: "your fodder cart",
  },
};

const hi: AssistantText = {
  title: "मंडीगो सहायक",
  fabLabel: "मंडीगो से पूछें",
  welcome:
    "नमस्ते! मुझसे किसी फसल का भाव पूछें, या बताएं क्या करना है। आप लिख सकते हैं या माइक दबाकर बोल सकते हैं।",
  placeholder: "भाव पूछें या बताएं क्या करना है…",
  send: "भेजें",
  suggestions: ["वाशी APMC में प्याज का भाव", "नक्शा खोलो", "प्याज का भाव ₹20 जोड़ो", "फसल नुकसान दर्ज करो"],
  thinking: "भाव देख रहा हूँ…",
  askCommodity: "कौन सी फसल? जैसे: \"वाशी APMC में प्याज का भाव\"।",
  apmcPrice: "{{market}} में {{commodity}} ({{date}}): ₹{{modal}} प्रति क्विंटल, यानी लगभग ₹{{perKg}} प्रति किलो।",
  apmcRange: "आज का दायरा: ₹{{min}} से ₹{{max}} प्रति क्विंटल।",
  apmcMissing: "{{market}} का APMC भाव अभी नहीं मिल पाया।",
  communityHeader: "{{place}} के पास मंडीगो उपयोगकर्ता, पिछले {{days}} दिन:",
  communityNearYou: "आपके",
  communitySelling: "बिक्री: ₹{{price}} प्रति {{unit}} ({{count}} रिपोर्ट)",
  communityBuying: "खरीद: ₹{{price}} प्रति {{unit}} ({{count}} रिपोर्ट)",
  noPrice: "{{place}} के पास {{commodity}} का हाल का भाव नहीं मिला। भाव नक्शे पर सभी रिपोर्ट दिखती हैं।",
  noLocation: "अपने पास के भाव के लिए लोकेशन चालू करें, या मंडी का नाम बताएं, जैसे \"पुणे में प्याज का भाव\"।",
  opening: "{{screen}} खोल रहा हूँ…",
  addPriceDone: "मैंने फसल डेटा जोड़ें में {{commodity}}{{price}} भर दिया है। मात्रा जांचें और सबमिट दबाएं।",
  addPriceNoPrice: "मैंने फसल डेटा जोड़ें में {{commodity}} चुन लिया है। भाव और मात्रा भरें, फिर सबमिट दबाएं।",
  addPriceAskCommodity: "कौन सी फसल? जैसे बोलें: \"प्याज का भाव ₹20 जोड़ो\"।",
  sellDone: "मैंने उत्पाद जोड़ें में {{commodity}} भर दिया है। बाकी जानकारी भरें और सबमिट करें।",
  sellNotAllowed: "डिजिटल ठेले पर सिर्फ किसान और रिटेलर खाते बेच सकते हैं। आप उसे देख सकते हैं: बोलें \"डिजिटल ठेला खोलो\"।",
  languageDone: "ठीक है, ऐप अब {{language}} में है।",
  greeting: "नमस्ते! मैं कैसे मदद करूँ? किसी फसल का भाव पूछें, या बोलें \"नक्शा खोलो\"।",
  help:
    "मैं ये कर सकता हूँ:\n• भाव बताना: \"वाशी APMC में प्याज का भाव\", \"टमाटर का रेट\"\n• स्क्रीन खोलना: \"नक्शा खोलो\", \"आंकड़े दिखाओ\", \"डिजिटल ठेला खोलो\", \"नुकसान दर्ज करो\"\n• फॉर्म भरना: \"प्याज का भाव ₹20 जोड़ो\", \"50 किलो टमाटर ₹30 में बेचना है\"\n• भाषा बदलना: \"मराठी में बदलो\"",
  unknown: "माफ़ कीजिए, समझ नहीं आया। बोलें \"वाशी में प्याज का भाव\", \"नक्शा खोलो\" या \"प्याज का भाव ₹20 जोड़ो\"।",
  openMap: "भाव नक्शा खोलें",
  openStats: "भाव का रुझान देखें",
  speakOn: "जवाब बोलकर सुनाएं",
  speakOff: "जवाब बोलना बंद करें",
  languageNames: { en: "अंग्रेज़ी", hi: "हिंदी", mr: "मराठी" },
  screens: {
    home: "होम",
    map: "भाव नक्शा",
    stats: "आंकड़े",
    crops: "फसल डेटा जोड़ें",
    profile: "आपकी प्रोफ़ाइल",
    damage: "फसल नुकसान रिपोर्ट",
    thela: "डिजिटल ठेला",
    addProduce: "उत्पाद जोड़ें",
    fodder: "चारा बाज़ार",
    addFodder: "चारा जोड़ें",
    fodderCart: "चारा कार्ट",
  },
};

const mr: AssistantText = {
  title: "मंडीगो सहाय्यक",
  fabLabel: "मंडीगोला विचारा",
  welcome:
    "नमस्कार! मला कोणत्याही पिकाचा भाव विचारा, किंवा काय करायचे ते सांगा. तुम्ही लिहू शकता किंवा माइक दाबून बोलू शकता.",
  placeholder: "भाव विचारा किंवा काय करायचे ते सांगा…",
  send: "पाठवा",
  suggestions: ["वाशी APMC मध्ये कांद्याचा भाव", "नकाशा उघडा", "कांदा भाव ₹20 टाका", "पीक नुकसान नोंदवा"],
  thinking: "भाव पाहत आहे…",
  askCommodity: "कोणते पीक? उदा.: \"वाशी APMC मध्ये कांद्याचा भाव\".",
  apmcPrice: "{{market}} येथे {{commodity}} ({{date}}): ₹{{modal}} प्रति क्विंटल, म्हणजे सुमारे ₹{{perKg}} प्रति किलो.",
  apmcRange: "आजचा दर: ₹{{min}} ते ₹{{max}} प्रति क्विंटल.",
  apmcMissing: "{{market}} चा APMC भाव आत्ता मिळाला नाही.",
  communityHeader: "{{place}} जवळचे मंडीगो वापरकर्ते, मागील {{days}} दिवस:",
  communityNearYou: "तुमच्या",
  communitySelling: "विक्री: ₹{{price}} प्रति {{unit}} ({{count}} नोंदी)",
  communityBuying: "खरेदी: ₹{{price}} प्रति {{unit}} ({{count}} नोंदी)",
  noPrice: "{{place}} जवळ {{commodity}} चा अलीकडचा भाव मिळाला नाही. भाव नकाशावर सर्व नोंदी दिसतात.",
  noLocation: "जवळचे भाव पाहण्यासाठी लोकेशन चालू करा, किंवा बाजाराचे नाव सांगा, उदा. \"पुण्यात कांद्याचा भाव\".",
  opening: "{{screen}} उघडत आहे…",
  addPriceDone: "पीक माहिती जोडा मध्ये {{commodity}}{{price}} भरले आहे. प्रमाण तपासा आणि सबमिट दाबा.",
  addPriceNoPrice: "पीक माहिती जोडा मध्ये {{commodity}} निवडले आहे. भाव आणि प्रमाण भरा, मग सबमिट दाबा.",
  addPriceAskCommodity: "कोणते पीक? उदा. बोला: \"कांदा भाव ₹20 टाका\".",
  sellDone: "उत्पादन जोडा मध्ये {{commodity}} भरले आहे. बाकी माहिती भरा आणि सबमिट करा.",
  sellNotAllowed: "डिजिटल ठेल्यावर फक्त शेतकरी आणि किरकोळ विक्रेता खाती विकू शकतात. तुम्ही तो पाहू शकता: बोला \"डिजिटल ठेला उघडा\".",
  languageDone: "ठीक आहे, ॲप आता {{language}} मध्ये आहे.",
  greeting: "नमस्कार! मी कशी मदत करू? पिकाचा भाव विचारा, किंवा बोला \"नकाशा उघडा\".",
  help:
    "मी हे करू शकतो:\n• भाव सांगणे: \"वाशी APMC मध्ये कांद्याचा भाव\", \"टोमॅटोचा दर\"\n• स्क्रीन उघडणे: \"नकाशा उघडा\", \"आकडेवारी दाखवा\", \"डिजिटल ठेला उघडा\", \"नुकसान नोंदवा\"\n• फॉर्म भरणे: \"कांदा भाव ₹20 टाका\", \"50 किलो टोमॅटो ₹30 ला विकायचा आहे\"\n• भाषा बदलणे: \"हिंदी भाषा\"",
  unknown: "माफ करा, समजले नाही. बोला \"वाशीत कांद्याचा भाव\", \"नकाशा उघडा\" किंवा \"कांदा भाव ₹20 टाका\".",
  openMap: "भाव नकाशा उघडा",
  openStats: "भावाचा कल पहा",
  speakOn: "उत्तरे मोठ्याने वाचा",
  speakOff: "उत्तरे वाचणे थांबवा",
  languageNames: { en: "इंग्रजी", hi: "हिंदी", mr: "मराठी" },
  screens: {
    home: "होम",
    map: "भाव नकाशा",
    stats: "आकडेवारी",
    crops: "पीक माहिती जोडा",
    profile: "तुमची प्रोफाइल",
    damage: "पीक नुकसान अहवाल",
    thela: "डिजिटल ठेला",
    addProduce: "उत्पादन जोडा",
    fodder: "चारा बाजार",
    addFodder: "चारा जोडा",
    fodderCart: "चारा कार्ट",
  },
};

export const assistantText: Record<LanguageCode, AssistantText> = { en, hi, mr };

/** Fills {{name}} parts: fillText("Hi {{name}}", { name: "Ram" }) -> "Hi Ram". */
export const fillText = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key) => (key in values ? String(values[key]) : ""));
