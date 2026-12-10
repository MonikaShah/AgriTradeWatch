// locales/voiceover.ts
// Spoken voice-over scripts for the Add Produce, Report Damage and
// Digital Thela screens. Kept in their own file so the main locale files
// (en.ts, hi.ts, mr.ts) do not need to change.
//
// Text in {{double braces}} is filled in at runtime, mostly with the
// button names from the main locale files so the voice always says the
// same words the user sees on screen.
import type { LanguageCode } from "./index";

export interface VoiceOverScript {
  ui: {
    listen: string;
    stop: string;
    readAloud: string;
    languageName: string;
    voiceMissingTitle: string;
    voiceMissing: string;
    usingHindiVoice: string;
    ok: string;
  };
  addProduce: {
    intro: string;
    commodity: string;
    newCommodity: string;
    variety: string;
    quantity: string;
    cost: string;
    unit: string;
    location: string;
    map: string;
    description: string;
    voiceNote: string;
    photo: string;
    submit: string;
  };
  damageCrop: {
    intro: string;
    commodity: string;
    amount: string;
    unit: string;
    place: string;
    date: string;
    remarks: string;
    photo: string;
    submit: string;
  };
  digitalThela: {
    intro: string;
    categories: string;
    filter: string;
    map: string;
    addButton: string;
    count: string;
    item: string;
    noListings: string;
    fodderIntro: string;
    fodderAdd: string;
  };
}

const en: VoiceOverScript = {
  ui: {
    listen: "Listen",
    stop: "Stop",
    readAloud: "Read aloud",
    languageName: "English",
    voiceMissingTitle: "Voice not installed",
    voiceMissing:
      "This phone does not have a {{language}} voice. To install it, open Settings, then Language, then Text-to-speech, and download the {{language}} voice.",
    usingHindiVoice:
      "This phone does not have a Marathi voice, so a Hindi voice is reading instead. To get the Marathi voice, open Settings, then Language, then Text-to-speech, and download Marathi.",
    ok: "OK",
  },
  addProduce: {
    intro:
      "Add your produce for sale. Fill in each box from top to bottom. Tap the speaker next to any box to hear what to fill. Boxes with a star must be filled.",
    commodity:
      "Commodity. Choose the crop you want to sell from the list. If your crop is not in the list, choose Other and type its name.",
    newCommodity: "New commodity name. Type the name of your crop.",
    variety: "Variety name. Type the variety of your crop, for example Desi or Hybrid.",
    quantity: "Quantity for sale. Type how much you want to sell, as a number.",
    cost: "Cost per unit. Type your price in rupees for one unit.",
    unit: "Unit. Choose the unit, for example kilogram, bundle, piece or dozen.",
    location: "Location. Choose your state, district and tehsil from the lists.",
    map: "Map. Move the marker on the map to the place where your produce is kept. Then tap the {{confirm}} button.",
    description:
      "Description. This is optional. Write about the quality and freshness of your produce.",
    voiceNote:
      "Voice description. This is optional. Tap {{start}} and speak about your produce. When you finish, tap {{stop}}.",
    photo:
      "Photo. This is optional. Tap {{camera}} to use the camera, or tap {{gallery}} to pick a photo you already have.",
    submit: "When everything is filled, tap the {{submit}} button at the bottom.",
  },
  damageCrop: {
    intro:
      "Report crop damage. Fill in each box from top to bottom. Tap the speaker next to any box to hear what to fill.",
    commodity: "Crop. Choose the crop that was damaged from the list.",
    amount: "Damage amount. Type how much crop was damaged, as a number.",
    unit: "Unit. Choose acres if you are counting land, or ton if you are counting weight.",
    place:
      "Place of damage. Choose On Field if the crop was damaged on the farm, or On Market if it was damaged at the market.",
    date: "Date of damage. Tap the calendar and choose the day the damage happened.",
    remarks: "Remarks. Write what happened, for example rain, hail, pests or disease.",
    photo:
      "Photo. Tap {{camera}} to use the camera, or tap {{gallery}} to pick a photo of the damaged crop that you already have.",
    submit: "When everything is filled, tap the {{submit}} button at the bottom.",
  },
  digitalThela: {
    intro:
      "This is the Digital Thela. Here you can see fresh produce that farmers near you are selling.",
    categories: "At the top, tap a category to see vegetables, fruits, other crops, or fodder.",
    filter: "Use the commodity list to see only one crop.",
    map: "The list and the map show each seller. Tap a seller's name to see their details and contact them.",
    addButton: "To sell your own produce, tap the purple plus button at the bottom left.",
    count: "{{count}} listings are available now.",
    item: "{{seller}} is selling {{commodity}}, variety {{variety}}. {{quantity}} {{unit}}, at {{cost}} rupees per {{unit}}.",
    noListings: "No listings are available right now.",
    fodderIntro:
      "This is the fodder market. Each card shows a fodder listing with its price, area and harvest date. Tap {{addToCart}} to buy, then open the cart to place your order.",
    fodderAdd: "To sell your fodder, tap the green plus button at the bottom left.",
  },
};

const hi: VoiceOverScript = {
  ui: {
    listen: "सुनें",
    stop: "रोकें",
    readAloud: "पढ़कर सुनाएँ",
    languageName: "हिंदी",
    voiceMissingTitle: "आवाज़ इंस्टॉल नहीं है",
    voiceMissing:
      "इस फ़ोन में {{language}} आवाज़ नहीं है। इसे इंस्टॉल करने के लिए सेटिंग्स में जाकर भाषा, फिर टेक्स्ट-टू-स्पीच खोलें और {{language}} आवाज़ डाउनलोड करें।",
    usingHindiVoice:
      "इस फ़ोन में मराठी आवाज़ नहीं है, इसलिए हिंदी आवाज़ में पढ़ा जा रहा है। मराठी आवाज़ के लिए सेटिंग्स में जाकर भाषा, फिर टेक्स्ट-टू-स्पीच खोलें और मराठी डाउनलोड करें।",
    ok: "ठीक है",
  },
  addProduce: {
    intro:
      "बिक्री के लिए अपनी उपज जोड़ें। ऊपर से नीचे तक हर खाना भरें। किसी भी खाने के पास स्पीकर बटन दबाकर सुनें कि उसमें क्या भरना है। तारे वाले खाने भरना ज़रूरी है।",
    commodity:
      "फसल। सूची में से वह फसल चुनें जो आप बेचना चाहते हैं। अगर आपकी फसल सूची में नहीं है, तो अन्य चुनें और उसका नाम लिखें।",
    newCommodity: "नई फसल का नाम। अपनी फसल का नाम लिखें।",
    variety: "किस्म का नाम। अपनी फसल की किस्म लिखें, जैसे देसी या हाइब्रिड।",
    quantity: "बिक्री की मात्रा। आप कितना बेचना चाहते हैं, वह संख्या में लिखें।",
    cost: "प्रति इकाई कीमत। एक इकाई की कीमत रुपये में लिखें।",
    unit: "इकाई। इकाई चुनें, जैसे किलो, गड्डी, नग या दर्जन।",
    location: "स्थान। सूची में से अपना राज्य, ज़िला और तहसील चुनें।",
    map: "नक्शा। नक्शे पर निशान को उस जगह पर खिसकाएँ जहाँ आपकी उपज रखी है। फिर {{confirm}} बटन दबाएँ।",
    description: "विवरण। यह ज़रूरी नहीं है। अपनी उपज की गुणवत्ता और ताज़गी के बारे में लिखें।",
    voiceNote:
      "आवाज़ में विवरण। यह ज़रूरी नहीं है। {{start}} दबाएँ और अपनी उपज के बारे में बोलें। बोलने के बाद {{stop}} दबाएँ।",
    photo:
      "फ़ोटो। यह ज़रूरी नहीं है। कैमरे से फ़ोटो लेने के लिए {{camera}} दबाएँ, या पहले से रखी फ़ोटो चुनने के लिए {{gallery}} दबाएँ।",
    submit: "सब कुछ भरने के बाद, नीचे {{submit}} बटन दबाएँ।",
  },
  damageCrop: {
    intro:
      "फसल नुकसान की रिपोर्ट करें। ऊपर से नीचे तक हर खाना भरें। किसी भी खाने के पास स्पीकर बटन दबाकर सुनें कि उसमें क्या भरना है।",
    commodity: "फसल। सूची में से वह फसल चुनें जिसका नुकसान हुआ है।",
    amount: "नुकसान की मात्रा। कितनी फसल का नुकसान हुआ है, वह संख्या में लिखें।",
    unit: "इकाई। ज़मीन के हिसाब से गिनना हो तो एकड़ चुनें, और वज़न के हिसाब से गिनना हो तो टन चुनें।",
    place:
      "नुकसान की जगह। अगर फसल खेत में खराब हुई है तो ऑन फ़ील्ड चुनें, और अगर मंडी में खराब हुई है तो ऑन मार्केट चुनें।",
    date: "नुकसान की तारीख। कैलेंडर बटन दबाएँ और वह दिन चुनें जिस दिन नुकसान हुआ।",
    remarks: "टिप्पणी। लिखें कि क्या हुआ, जैसे बारिश, ओले, कीड़े या बीमारी।",
    photo:
      "फ़ोटो। कैमरे से फ़ोटो लेने के लिए {{camera}} दबाएँ, या खराब फसल की पहले से रखी फ़ोटो चुनने के लिए {{gallery}} दबाएँ।",
    submit: "सब कुछ भरने के बाद, नीचे {{submit}} बटन दबाएँ।",
  },
  digitalThela: {
    intro:
      "यह डिजिटल ठेला है। यहाँ आप अपने आस-पास के किसानों की बेची जा रही ताज़ा उपज देख सकते हैं।",
    categories: "ऊपर किसी श्रेणी को दबाकर सब्ज़ियाँ, फल, दूसरी फसलें या चारा देखें।",
    filter: "सिर्फ़ एक फसल देखने के लिए फसल की सूची का इस्तेमाल करें।",
    map: "सूची और नक्शे में हर विक्रेता दिखता है। विक्रेता की जानकारी देखने और उनसे संपर्क करने के लिए उनके नाम को दबाएँ।",
    addButton: "अपनी उपज बेचने के लिए नीचे बाईं ओर बैंगनी रंग का प्लस बटन दबाएँ।",
    count: "अभी {{count}} लिस्टिंग उपलब्ध हैं।",
    item: "{{seller}} {{commodity}} बेच रहे हैं, किस्म {{variety}}। {{quantity}} {{unit}}, {{cost}} रुपये प्रति {{unit}}।",
    noListings: "अभी कोई लिस्टिंग उपलब्ध नहीं है।",
    fodderIntro:
      "यह चारा बाज़ार है। हर कार्ड पर चारे की कीमत, रकबा और कटाई की तारीख दिखती है। खरीदने के लिए {{addToCart}} दबाएँ, फिर ऑर्डर देने के लिए कार्ट खोलें।",
    fodderAdd: "अपना चारा बेचने के लिए नीचे बाईं ओर हरे रंग का प्लस बटन दबाएँ।",
  },
};

const mr: VoiceOverScript = {
  ui: {
    listen: "ऐका",
    stop: "थांबा",
    readAloud: "वाचून दाखवा",
    languageName: "मराठी",
    voiceMissingTitle: "आवाज इंस्टॉल केलेला नाही",
    voiceMissing:
      "या फोनमध्ये {{language}} आवाज नाही. तो इंस्टॉल करण्यासाठी सेटिंग्जमध्ये भाषा, मग टेक्स्ट-टू-स्पीच उघडा आणि {{language}} आवाज डाउनलोड करा.",
    usingHindiVoice:
      "या फोनमध्ये मराठी आवाज नाही, म्हणून हिंदी आवाजात वाचले जात आहे. मराठी आवाज मिळवण्यासाठी सेटिंग्जमध्ये भाषा, मग टेक्स्ट-टू-स्पीच उघडा आणि मराठी डाउनलोड करा.",
    ok: "ठीक आहे",
  },
  addProduce: {
    intro:
      "विक्रीसाठी तुमचा माल जोडा. वरून खालपर्यंत प्रत्येक रकाना भरा. कोणत्याही रकान्याजवळचे स्पीकर बटण दाबून त्यात काय भरायचे ते ऐका. तारा असलेले रकाने भरणे आवश्यक आहे.",
    commodity:
      "पीक. तुम्हाला विकायचे असलेले पीक यादीतून निवडा. तुमचे पीक यादीत नसेल तर इतर निवडा आणि त्याचे नाव लिहा.",
    newCommodity: "नवीन पिकाचे नाव. तुमच्या पिकाचे नाव लिहा.",
    variety: "जातीचे नाव. तुमच्या पिकाची जात लिहा, उदाहरणार्थ देशी किंवा हायब्रिड.",
    quantity: "विक्रीसाठी प्रमाण. तुम्हाला किती विकायचे आहे ते आकड्यात लिहा.",
    cost: "प्रति एकक किंमत. एका एककाची किंमत रुपयांमध्ये लिहा.",
    unit: "एकक. एकक निवडा, उदाहरणार्थ किलो, जुडी, नग किंवा डझन.",
    location: "ठिकाण. यादीतून तुमचे राज्य, जिल्हा आणि तालुका निवडा.",
    map: "नकाशा. तुमचा माल जिथे ठेवला आहे तिथे नकाशावरील खूण सरकवा. मग {{confirm}} बटण दाबा.",
    description: "वर्णन. हे आवश्यक नाही. तुमच्या मालाचा दर्जा आणि ताजेपणा याबद्दल लिहा.",
    voiceNote:
      "आवाजातील वर्णन. हे आवश्यक नाही. {{start}} दाबा आणि तुमच्या मालाबद्दल बोला. बोलून झाल्यावर {{stop}} दाबा.",
    photo:
      "फोटो. हे आवश्यक नाही. कॅमेऱ्याने फोटो काढण्यासाठी {{camera}} दाबा, किंवा आधीचा फोटो निवडण्यासाठी {{gallery}} दाबा.",
    submit: "सर्व माहिती भरल्यानंतर खाली {{submit}} बटण दाबा.",
  },
  damageCrop: {
    intro:
      "पीक नुकसानाची नोंद करा. वरून खालपर्यंत प्रत्येक रकाना भरा. कोणत्याही रकान्याजवळचे स्पीकर बटण दाबून त्यात काय भरायचे ते ऐका.",
    commodity: "पीक. ज्या पिकाचे नुकसान झाले आहे ते यादीतून निवडा.",
    amount: "नुकसानाचे प्रमाण. किती पिकाचे नुकसान झाले ते आकड्यात लिहा.",
    unit: "एकक. जमिनीनुसार मोजायचे असेल तर एकर निवडा, आणि वजनानुसार मोजायचे असेल तर टन निवडा.",
    place:
      "नुकसानाचे ठिकाण. पीक शेतात खराब झाले असेल तर ऑन फील्ड निवडा, आणि बाजारात खराब झाले असेल तर ऑन मार्केट निवडा.",
    date: "नुकसानाची तारीख. कॅलेंडर बटण दाबा आणि ज्या दिवशी नुकसान झाले तो दिवस निवडा.",
    remarks: "शेरा. काय झाले ते लिहा, उदाहरणार्थ पाऊस, गारपीट, कीड किंवा रोग.",
    photo:
      "फोटो. कॅमेऱ्याने फोटो काढण्यासाठी {{camera}} दाबा, किंवा खराब पिकाचा आधीचा फोटो निवडण्यासाठी {{gallery}} दाबा.",
    submit: "सर्व माहिती भरल्यानंतर खाली {{submit}} बटण दाबा.",
  },
  digitalThela: {
    intro:
      "हा डिजिटल ठेला आहे. इथे तुमच्या जवळचे शेतकरी विकत असलेला ताजा माल तुम्ही पाहू शकता.",
    categories: "वरती एखादा प्रकार दाबून भाज्या, फळे, इतर पिके किंवा चारा पाहा.",
    filter: "फक्त एकच पीक पाहण्यासाठी पिकांची यादी वापरा.",
    map: "यादीत आणि नकाशावर प्रत्येक विक्रेता दिसतो. विक्रेत्याची माहिती पाहण्यासाठी आणि त्यांच्याशी संपर्क करण्यासाठी त्यांच्या नावावर दाबा.",
    addButton: "तुमचा माल विकण्यासाठी खाली डावीकडील जांभळे अधिक बटण दाबा.",
    count: "सध्या {{count}} नोंदी उपलब्ध आहेत.",
    item: "{{seller}} {{commodity}} विकत आहेत, जात {{variety}}. {{quantity}} {{unit}}, प्रति {{unit}} {{cost}} रुपये.",
    noListings: "सध्या कोणतीही नोंद उपलब्ध नाही.",
    fodderIntro:
      "हा चारा बाजार आहे. प्रत्येक कार्डवर चाऱ्याची किंमत, क्षेत्र आणि कापणीची तारीख दिसते. खरेदी करण्यासाठी {{addToCart}} दाबा, आणि मग ऑर्डर देण्यासाठी कार्ट उघडा.",
    fodderAdd: "तुमचा चारा विकण्यासाठी खाली डावीकडील हिरवे अधिक बटण दाबा.",
  },
};

export const voiceOverScripts: Record<LanguageCode, VoiceOverScript> = { en, hi, mr };

/** Fills {{name}} placeholders. Unknown placeholders are removed. */
export const fillVoiceText = (
  text: string,
  params: Record<string, string | number | undefined | null> = {}
): string =>
  text.replace(/{{\s*(\w+)\s*}}/g, (_, key) => {
    const value = params[key];
    return value === undefined || value === null ? "" : String(value);
  });
