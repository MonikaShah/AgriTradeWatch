// locales/speechInput.ts
// Messages for speech-to-text (tap the mic and speak to fill a box),
// in English, Hindi and Marathi. Kept separate from en.ts / hi.ts / mr.ts.
import type { LanguageCode } from "./index";

export interface SpeechInputText {
  speakToFill: string;
  stopListening: string;
  title: string;
  permission: string;
  unavailable: string;
  noSpeech: string;
  network: string;
  busy: string;
  failed: string;
  noMatch: string;
  marathiFallback: string;
  ok: string;
}

const en: SpeechInputText = {
  speakToFill: "Speak to fill",
  stopListening: "Stop listening",
  title: "Speech input",
  permission: "Please allow microphone access in your phone settings to fill boxes by speaking.",
  unavailable:
    "Speech input is not available on this phone. Install or update the Google app, then try again.",
  noSpeech: "Didn't catch that. Tap the mic and speak again.",
  network: "Speech input needs internet. Check your connection and try again.",
  busy: "The mic is busy. Wait a moment and try again.",
  failed: "Speech input stopped. Please try again.",
  noMatch: 'Could not find "{{text}}" in the list. Please choose it from the list.',
  marathiFallback:
    "Marathi speech input is not available on this phone, so Hindi is being used. You can still speak in Marathi.",
  ok: "OK",
};

const hi: SpeechInputText = {
  speakToFill: "बोलकर भरें",
  stopListening: "सुनना बंद करें",
  title: "बोलकर लिखें",
  permission: "बोलकर खाने भरने के लिए फ़ोन की सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।",
  unavailable:
    "इस फ़ोन पर बोलकर लिखने की सुविधा नहीं है। Google ऐप इंस्टॉल या अपडेट करें, फिर दोबारा कोशिश करें।",
  noSpeech: "आवाज़ सुनाई नहीं दी। माइक दबाएँ और फिर से बोलें।",
  network: "बोलकर लिखने के लिए इंटरनेट चाहिए। कनेक्शन जाँचें और दोबारा कोशिश करें।",
  busy: "माइक अभी व्यस्त है। थोड़ा रुककर दोबारा कोशिश करें।",
  failed: "बोलकर लिखना रुक गया। कृपया दोबारा कोशिश करें।",
  noMatch: '"{{text}}" सूची में नहीं मिला। कृपया सूची में से चुनें।',
  marathiFallback:
    "इस फ़ोन पर मराठी में बोलकर लिखने की सुविधा नहीं है, इसलिए हिंदी इस्तेमाल हो रही है। आप फिर भी मराठी में बोल सकते हैं।",
  ok: "ठीक है",
};

const mr: SpeechInputText = {
  speakToFill: "बोलून भरा",
  stopListening: "ऐकणे थांबवा",
  title: "बोलून लिहा",
  permission: "बोलून रकाने भरण्यासाठी फोनच्या सेटिंग्जमध्ये मायक्रोफोनची परवानगी द्या.",
  unavailable:
    "या फोनवर बोलून लिहिण्याची सुविधा नाही. Google ॲप इंस्टॉल किंवा अपडेट करा, आणि पुन्हा प्रयत्न करा.",
  noSpeech: "आवाज ऐकू आला नाही. माइक दाबा आणि पुन्हा बोला.",
  network: "बोलून लिहिण्यासाठी इंटरनेट लागते. कनेक्शन तपासा आणि पुन्हा प्रयत्न करा.",
  busy: "माइक सध्या व्यस्त आहे. थोडे थांबून पुन्हा प्रयत्न करा.",
  failed: "बोलून लिहिणे थांबले. कृपया पुन्हा प्रयत्न करा.",
  noMatch: '"{{text}}" यादीत सापडले नाही. कृपया यादीतून निवडा.',
  marathiFallback:
    "या फोनवर मराठीत बोलून लिहिण्याची सुविधा नाही, म्हणून हिंदी वापरली जात आहे. तुम्ही तरीही मराठीत बोलू शकता.",
  ok: "ठीक आहे",
};

export const speechInputText: Record<LanguageCode, SpeechInputText> = { en, hi, mr };
