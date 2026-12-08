import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useGlobal } from "@/context/global-provider";
import { useFodderCart, FodderCartItem } from "@/context/fodder-cart-provider";
import { useTranslation } from "@/hooks/useTranslation";
import { fodderService } from "@/services/fodder-service";
import { sanitizeDecimalInput, parseDecimal } from "@/utils/decimalInput";
import { estimateFodderOrder, formatRupees, maxQuantity, FodderEstimate } from "@/utils/fodder";
import LocationFields, { LocationValue } from "@/components/fodder/LocationFields";
import { fodderStyles as s, FODDER_GREEN, FODDER_GREEN_DARK } from "@/components/fodder/styles";

type Step = "cart" | "review";

const FodderCart: React.FC = () => {
  const navigation = useNavigation<any>();
  const { t, interpolate } = useTranslation();
  const { currentLocation, mainUser } = useGlobal();
  const { items, updateItem, removeFromCart, clearCart } = useFodderCart();

  const [step, setStep] = useState<Step>("cart");
  const [destination, setDestination] = useState<LocationValue>({ district: "", tehsil: "", village: "" });
  const [phone, setPhone] = useState<string>((mainUser as { mobile?: string } | null)?.mobile ?? "");
  const [message, setMessage] = useState("");
  const [placing, setPlacing] = useState(false);

  const destCoords = currentLocation
    ? { latitude: currentLocation.latitude, longitude: currentLocation.longitude }
    : null;

  const estimates = useMemo(() => {
    const map = new Map<number, FodderEstimate>();
    items.forEach((i) =>
      map.set(
        i.listing.id,
        estimateFodderOrder(i.listing, parseDecimal(i.quantity), i.harvestingRequired, i.transportationRequired, destCoords)
      )
    );
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, currentLocation?.latitude, currentLocation?.longitude]);

  const grandTotal = items.reduce((sum, i) => sum + (estimates.get(i.listing.id)?.total ?? 0), 0);

  const unitLabel = (i: FodderCartItem) => (i.listing.price_basis === "acre" ? t.fodder.acres : t.fodder.tonnes);

  const validate = (): boolean => {
    for (const i of items) {
      const q = parseDecimal(i.quantity);
      if (isNaN(q) || q <= 0) {
        Alert.alert(t.common.error, interpolate(t.fodder.enterQuantityFor, { crop: i.listing.crop_name }));
        return false;
      }
      const max = maxQuantity(i.listing);
      if (max > 0 && q > max) {
        Alert.alert(
          t.common.error,
          interpolate(t.fodder.quantityTooHigh, { crop: i.listing.crop_name, max: `${max} ${unitLabel(i)}` })
        );
        return false;
      }
    }
    if (!destination.district || !destination.tehsil || !destination.village) {
      Alert.alert(t.common.error, t.fodder.enterDelivery);
      return false;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      Alert.alert(t.common.error, t.fodder.enterValidPhone);
      return false;
    }
    return true;
  };

  const placeOrder = async () => {
    setPlacing(true);
    const failed: string[] = [];
    const placedIds: number[] = [];
    for (const i of items) {
      const q = parseDecimal(i.quantity);
      const res = await fodderService.placeOrder({
        listing: i.listing.id,
        destination_state: "Maharashtra",
        destination_district: destination.district,
        destination_tehsil: destination.tehsil,
        destination_village: destination.village,
        destination_latitude: destCoords ? Number(destCoords.latitude.toFixed(6)) : null,
        destination_longitude: destCoords ? Number(destCoords.longitude.toFixed(6)) : null,
        requested_tonnes: i.listing.price_basis === "tonne" ? q : null,
        requested_acres: i.listing.price_basis === "acre" ? q : null,
        harvesting_required: i.harvestingRequired && i.listing.harvesting_included,
        transportation_required: i.transportationRequired && i.listing.transportation_needed,
        buyer_message: message.trim(),
        buyer_phone: phone.replace(/\D/g, "").slice(-10),
      });
      if (res.success) placedIds.push(i.listing.id);
      else failed.push(`${i.listing.crop_name} (${res.error})`);
    }
    setPlacing(false);

    if (failed.length === 0) {
      clearCart();
      Alert.alert(t.fodder.orderPlaced, t.fodder.orderPlacedMessage, [
        { text: t.common.ok, onPress: () => navigation.goBack() },
      ]);
    } else {
      placedIds.forEach(removeFromCart);
      setStep("cart");
      Alert.alert(t.fodder.orderPartlyFailed, interpolate(t.fodder.orderFailedFor, { items: failed.join(", ") }));
    }
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={s.screen} edges={["bottom"]}>
        <View style={s.empty}>
          <Ionicons name="cart-outline" size={64} color="#ccc" />
          <Text style={s.emptyText}>{t.fodder.cartEmpty}</Text>
          <TouchableOpacity style={[s.secondaryBtn, styles.browse]} onPress={() => navigation.goBack()}>
            <Text style={s.secondaryBtnText}>{t.fodder.browseFodder}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const estimateLines = (i: FodderCartItem) => {
    const e = estimates.get(i.listing.id);
    if (!e) return null;
    return (
      <View style={styles.estimate}>
        <View style={s.lineRow}>
          <Text style={s.lineLabel}>
            {t.fodder.basePrice} ({i.quantity || 0} {unitLabel(i)})
          </Text>
          <Text style={s.lineValue}>{formatRupees(e.base)}</Text>
        </View>
        {e.harvesting > 0 && (
          <View style={s.lineRow}>
            <Text style={s.lineLabel}>{t.fodder.harvestingCharge}</Text>
            <Text style={s.lineValue}>{formatRupees(e.harvesting)}</Text>
          </View>
        )}
        {e.transport > 0 && (
          <View style={s.lineRow}>
            <Text style={s.lineLabel}>{interpolate(t.fodder.transportLine, { km: e.distance ?? 0 })}</Text>
            <Text style={s.lineValue}>{formatRupees(e.transport)}</Text>
          </View>
        )}
        <View style={s.totalRow}>
          <Text style={s.totalLabel}>{t.fodder.estimatedTotal}</Text>
          <Text style={s.totalValue}>{formatRupees(e.total)}</Text>
        </View>
      </View>
    );
  };

  const itemHeader = (i: FodderCartItem) => (
    <View style={styles.itemHeader}>
      <View style={s.flex1}>
        <Text style={styles.itemTitle}>
          🌾 {i.listing.crop_name}
          {i.listing.variety ? ` · ${i.listing.variety}` : ""}
        </Text>
        <Text style={s.muted}>
          {i.listing.seller_name ? `${t.fodder.seller}: ${i.listing.seller_name} · ` : ""}
          {[i.listing.village, i.listing.district].filter(Boolean).join(", ")}
        </Text>
        <Text style={s.muted}>
          {formatRupees(Number(i.listing.price))} {i.listing.price_basis === "acre" ? t.fodder.perAcre : t.fodder.perTonne}
        </Text>
      </View>
    </View>
  );

  // ---------- Review step ----------
  if (step === "review") {
    return (
      <SafeAreaView style={s.screen} edges={["bottom"]}>
        <ScrollView contentContainerStyle={s.scroll}>
          <Text style={styles.stepTitle}>{t.fodder.reviewTitle}</Text>
          {items.map((i) => (
            <View key={i.listing.id} style={s.card}>
              {itemHeader(i)}
              {i.harvestingRequired && i.listing.harvesting_included && <Text style={styles.flag}>✂️ {t.fodder.needHarvesting}</Text>}
              {i.transportationRequired && i.listing.transportation_needed && <Text style={styles.flag}>🚚 {t.fodder.needTransport}</Text>}
              {estimateLines(i)}
            </View>
          ))}

          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.deliveryLocation}</Text>
            <Text style={s.lineValue}>
              {destination.village}, {destination.tehsil}, {destination.district}, Maharashtra
            </Text>
            <Text style={[s.muted, styles.gap]}>📞 {phone}</Text>
            {message ? <Text style={[s.muted, styles.gap]}>💬 {message}</Text> : null}
          </View>

          <View style={s.card}>
            <View style={styles.grand}>
              <Text style={s.totalLabel}>{t.fodder.grandTotal}</Text>
              <Text style={s.totalValue}>{formatRupees(grandTotal)}</Text>
            </View>
            <Text style={s.hint}>{t.fodder.estimateNote}</Text>
          </View>

          <View style={s.row}>
            <TouchableOpacity style={[s.secondaryBtn, s.flex1]} onPress={() => setStep("cart")} disabled={placing}>
              <Text style={s.secondaryBtnText}>{t.fodder.editOrder}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[s.primaryBtn, s.flex1, placing && s.primaryBtnDisabled]} onPress={placeOrder} disabled={placing}>
              {placing ? <ActivityIndicator color="#fff" /> : <Ionicons name="checkmark-circle" size={20} color="#fff" />}
              <Text style={s.primaryBtnText}>{placing ? t.fodder.placingOrder : t.fodder.placeOrder}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---------- Cart step ----------
  return (
    <SafeAreaView style={s.screen} edges={["bottom"]}>
      <KeyboardAvoidingView style={s.flex1} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {items.map((i) => {
            const max = maxQuantity(i.listing);
            return (
              <View key={i.listing.id} style={s.card}>
                {itemHeader(i)}
                <View style={s.inputGroup}>
                  <Text style={s.label}>{i.listing.price_basis === "acre" ? t.fodder.quantityAcres : t.fodder.quantityTonnes}</Text>
                  <TextInput
                    style={s.input}
                    value={i.quantity}
                    onChangeText={(v) => updateItem(i.listing.id, { quantity: sanitizeDecimalInput(v) })}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                    placeholderTextColor="#999"
                  />
                  {max > 0 && <Text style={s.hint}>{interpolate(t.fodder.maxAvailable, { value: `${max} ${unitLabel(i)}` })}</Text>}
                </View>
                {i.listing.harvesting_included && (
                  <View style={s.switchRow}>
                    <Text style={s.switchLabel}>{t.fodder.needHarvesting}</Text>
                    <Switch
                      value={i.harvestingRequired}
                      onValueChange={(v) => updateItem(i.listing.id, { harvestingRequired: v })}
                      trackColor={{ true: FODDER_GREEN, false: "#ccc" }}
                    />
                  </View>
                )}
                {i.listing.transportation_needed && (
                  <View style={s.switchRow}>
                    <Text style={s.switchLabel}>{t.fodder.needTransport}</Text>
                    <Switch
                      value={i.transportationRequired}
                      onValueChange={(v) => updateItem(i.listing.id, { transportationRequired: v })}
                      trackColor={{ true: FODDER_GREEN, false: "#ccc" }}
                    />
                  </View>
                )}
                {estimateLines(i)}
                <TouchableOpacity style={styles.remove} onPress={() => removeFromCart(i.listing.id)}>
                  <Ionicons name="trash-outline" size={16} color="#E63946" />
                  <Text style={styles.removeText}>{t.fodder.remove}</Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.deliveryLocation}</Text>
            <LocationFields value={destination} onChange={setDestination} />
            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.phone}</Text>
              <TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t.fodder.enterPhone} placeholderTextColor="#999" maxLength={13} />
            </View>
            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.message}</Text>
              <TextInput style={[s.input, s.multiline]} value={message} onChangeText={setMessage} placeholder={t.fodder.enterMessage} placeholderTextColor="#999" multiline />
            </View>
          </View>

          <TouchableOpacity style={s.primaryBtn} onPress={() => validate() && setStep("review")}>
            <Ionicons name="document-text" size={20} color="#fff" />
            <Text style={s.primaryBtnText}>{t.fodder.reviewOrder}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  browse: { marginTop: 16, paddingHorizontal: 24 },
  stepTitle: { fontSize: 18, fontWeight: "700", color: FODDER_GREEN_DARK, marginBottom: 12 },
  itemHeader: { flexDirection: "row", marginBottom: 10 },
  itemTitle: { fontSize: 16, fontWeight: "700", color: "#222", marginBottom: 2 },
  estimate: { backgroundColor: "#fafafa", borderRadius: 8, padding: 10, marginTop: 4 },
  flag: { fontSize: 13, color: FODDER_GREEN_DARK, marginBottom: 4 },
  remove: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-end", marginTop: 10 },
  removeText: { color: "#E63946", fontWeight: "600" },
  gap: { marginTop: 6 },
  grand: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
});

export default FodderCart;
