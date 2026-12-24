import { parseAssistantMessage } from "@/utils/assistantParser";
import { COMMODITIES } from "@/constants/appConstants";

const parse = (text: string) => parseAssistantMessage(text, COMMODITIES);

describe("assistant parser", () => {
  it("answers APMC prices", () => {
    const r = parse("what is onion price today in vashi apmc");
    expect(r.type).toBe("price");
    if (r.type === "price") {
      expect(r.commodity).toBe("Onion");
      expect(r.market?.id).toBe("vashi");
    }
    const mr = parse("आज वाशी मार्केटमध्ये कांद्याचा भाव काय आहे");
    expect(mr.type === "price" && mr.commodity === "Onion" && mr.market?.id === "vashi").toBe(true);
    const hi = parse("वाशी में प्याज का भाव क्या है");
    expect(hi.type === "price" && hi.commodity === "Onion").toBe(true);
  });

  it("opens screens", () => {
    expect(parse("open map")).toEqual({ type: "navigate", screen: "map", commodity: null });
    expect(parse("नकाशा उघडा")).toMatchObject({ type: "navigate", screen: "map" });
    expect(parse("मैप खोलो")).toMatchObject({ type: "navigate", screen: "map" });
    expect(parse("report crop damage")).toMatchObject({ type: "navigate", screen: "damage" });
  });

  it("fills Add Crop Data", () => {
    expect(parse("add onion price Rs 20 for me")).toMatchObject({ type: "addPrice", commodity: "Onion", price: "20" });
    expect(parse("I sold 50 kg tomato at 30 rupees")).toMatchObject({
      type: "addPrice", commodity: "Tomato", price: "30", quantity: "50", unit: "Kg", role: "seller",
    });
    expect(parse("माझ्यासाठी कांदा २० रुपये भाव टाका")).toMatchObject({ type: "addPrice", commodity: "Onion", price: "20" });
  });

  it("fills Add Produce for selling", () => {
    expect(parse("sell 50 kg tomato at 30 on thela")).toMatchObject({
      type: "sell", commodity: "Tomato", price: "30", quantity: "50", unit: "Kg",
    });
  });

  it("changes language", () => {
    expect(parse("switch to marathi")).toEqual({ type: "language", language: "mr" });
  });
});
