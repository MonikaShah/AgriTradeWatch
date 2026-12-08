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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useGlobal } from "@/context/global-provider";
import { useTranslation } from "@/hooks/useTranslation";
import { useCommodities } from "@/hooks/useCommodities";
import { fodderService, AvailableAt, PriceBasis, NewFodderListing } from "@/services/fodder-service";
import { sanitizeDecimalInput, parseDecimal } from "@/utils/decimalInput";
import { FALLBACK_FODDER_CROPS } from "@/utils/fodder";
import LocationFields, { LocationValue } from "@/components/fodder/LocationFields";
import { fodderStyles as s, FODDER_GREEN } from "@/components/fodder/styles";

const OTHER = "__other__";

const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const AddFodder: React.FC = () => {
  const navigation = useNavigation<any>();
  const { t, interpolate } = useTranslation();
  const { currentLocation } = useGlobal();
  const { commodities } = useCommodities() as { commodities: Array<{ label: string; type?: string }> };

  const fodderCrops = useMemo(() => {
    const fromApi = commodities.filter((c) => c.type === "fodder").map((c) => c.label);
    return fromApi.length ? fromApi : FALLBACK_FODDER_CROPS;
  }, [commodities]);

  const thisYear = new Date().getFullYear();
  const years = [thisYear - 2, thisYear - 1, thisYear, thisYear + 1];

  const [crop, setCrop] = useState("");
  const [otherCrop, setOtherCrop] = useState("");
  const [variety, setVariety] = useState("");
  const [availableAt, setAvailableAt] = useState<AvailableAt>("farm");
  const [location, setLocation] = useState<LocationValue>({ district: "", tehsil: "", village: "" });
  const [area, setArea] = useState("");
  const [tonnes, setTonnes] = useState("");
  const [plantMonth, setPlantMonth] = useState<number | null>(null);
  const [plantYear, setPlantYear] = useState<number | null>(null);
  const [harvestDate, setHarvestDate] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [priceBasis, setPriceBasis] = useState<PriceBasis>("tonne");
  const [price, setPrice] = useState("");
  const [harvesting, setHarvesting] = useState(false);
  const [harvestingCost, setHarvestingCost] = useState("");
  const [transport, setTransport] = useState(false);
  const [transportCharge, setTransportCharge] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const basisWord = priceBasis === "acre" ? t.fodder.acre : t.fodder.tonne;

  const segment = <T extends string>(value: T, options: Array<{ value: T; label: string }>, set: (v: T) => void) => (
    <View style={s.segment}>
      {options.map((o) => (
        <TouchableOpacity
          key={o.value}
          style={[s.segmentBtn, value === o.value && s.segmentBtnActive]}
          onPress={() => set(o.value)}
        >
          <Text style={[s.segmentText, value === o.value && s.segmentTextActive]}>{o.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const handleSubmit = async () => {
    const cropName = crop === OTHER ? otherCrop.trim() : crop;
    const nArea = parseDecimal(area);
    const nTonnes = parseDecimal(tonnes);
    const nPrice = parseDecimal(price);

    if (!cropName || !location.district || !location.tehsil || !location.village || !area || !tonnes || !price) {
      Alert.alert(t.common.error, t.fodder.fillRequired);
      return;
    }
    const checks: Array<[number, string]> = [
      [nArea, t.fodder.areaAcres],
      [nTonnes, t.fodder.expectedTonnes],
      [nPrice, t.fodder.price],
    ];
    if (harvesting && harvestingCost) checks.push([parseDecimal(harvestingCost), t.fodder.harvestingCost]);
    if (transport && transportCharge) checks.push([parseDecimal(transportCharge), t.fodder.transportCharge]);
    for (const [n, label] of checks) {
      if (isNaN(n) || n <= 0) {
        Alert.alert(t.common.error, interpolate(t.fodder.validNumber, { field: label.replace(/\s*\*$/, "") }));
        return;
      }
    }

    const payload: NewFodderListing = {
      crop_name: cropName,
      variety: variety.trim(),
      available_at: availableAt,
      state: "Maharashtra",
      district: location.district,
      tehsil: location.tehsil,
      village: location.village,
      latitude: currentLocation ? Number(currentLocation.latitude.toFixed(6)) : null,
      longitude: currentLocation ? Number(currentLocation.longitude.toFixed(6)) : null,
      sugarcane_area_acres: nArea,
      expected_tonnes: nTonnes,
      plantation_month: plantMonth,
      plantation_year: plantYear,
      expected_harvest_date: harvestDate,
      price_basis: priceBasis,
      price: nPrice,
      harvesting_included: harvesting,
      harvesting_cost: harvesting && harvestingCost ? parseDecimal(harvestingCost) : null,
      transportation_needed: transport,
      transportation_charge_per_km: transport && transportCharge ? parseDecimal(transportCharge) : null,
      description: description.trim(),
    };

    setSubmitting(true);
    const res = await fodderService.createListing(payload);
    setSubmitting(false);

    if (res.success) {
      Alert.alert(t.common.success, t.fodder.listingAdded, [
        { text: t.common.ok, onPress: () => navigation.goBack() },
      ]);
    } else {
      Alert.alert(t.common.error, res.error || t.fodder.fillRequired);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={["bottom"]}>
      <KeyboardAvoidingView style={s.flex1} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          {/* Fodder details */}
          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.fodderDetails}</Text>

            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.cropName}</Text>
              <View style={s.pickerBox}>
                <Picker selectedValue={crop} onValueChange={(v) => setCrop(String(v ?? ""))} style={s.picker} dropdownIconColor="#000">
                  <Picker.Item label={t.fodder.chooseCrop} value="" color="#666" />
                  {fodderCrops.map((c) => (
                    <Picker.Item key={c} label={c} value={c} color="#000" />
                  ))}
                  <Picker.Item label={t.fodder.otherCrop} value={OTHER} color="#000" />
                </Picker>
              </View>
              {crop === OTHER && (
                <TextInput
                  style={[s.input, { marginTop: 8 }]}
                  value={otherCrop}
                  onChangeText={setOtherCrop}
                  placeholder={t.fodder.enterCropName}
                  placeholderTextColor="#999"
                />
              )}
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.variety}</Text>
              <TextInput style={s.input} value={variety} onChangeText={setVariety} placeholder={t.fodder.enterVariety} placeholderTextColor="#999" />
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.availableAt}</Text>
              {segment<AvailableAt>(availableAt, [
                { value: "farm", label: t.fodder.availableAtFarm },
                { value: "home", label: t.fodder.availableAtHome },
              ], setAvailableAt)}
            </View>
          </View>

          {/* Location */}
          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.locationTitle}</Text>
            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.state}</Text>
              <TextInput style={[s.input, { backgroundColor: "#f3f3f3" }]} value="Maharashtra" editable={false} />
            </View>
            <LocationFields value={location} onChange={setLocation} />
            <Text style={s.label}>{t.fodder.gpsLocation}</Text>
            <Text style={s.muted}>
              {currentLocation
                ? `📍 ${currentLocation.latitude.toFixed(5)}, ${currentLocation.longitude.toFixed(5)}`
                : t.fodder.locationNotAvailable}
            </Text>
          </View>

          {/* Crop & quantity */}
          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.cropDetailsTitle}</Text>
            <View style={s.row}>
              <View style={[s.inputGroup, s.flex1]}>
                <Text style={s.label}>{t.fodder.areaAcres}</Text>
                <TextInput style={s.input} value={area} onChangeText={(v) => setArea(sanitizeDecimalInput(v))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#999" />
              </View>
              <View style={[s.inputGroup, s.flex1]}>
                <Text style={s.label}>{t.fodder.expectedTonnes}</Text>
                <TextInput style={s.input} value={tonnes} onChangeText={(v) => setTonnes(sanitizeDecimalInput(v))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#999" />
              </View>
            </View>

            <View style={s.row}>
              <View style={[s.inputGroup, s.flex1]}>
                <Text style={s.label}>{t.fodder.plantationMonth}</Text>
                <View style={s.pickerBox}>
                  <Picker selectedValue={plantMonth} onValueChange={(v) => setPlantMonth(v ? Number(v) : null)} style={s.picker} dropdownIconColor="#000">
                    <Picker.Item label={t.fodder.chooseMonth} value={null} color="#666" />
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <Picker.Item key={m} label={String(m).padStart(2, "0")} value={m} color="#000" />
                    ))}
                  </Picker>
                </View>
              </View>
              <View style={[s.inputGroup, s.flex1]}>
                <Text style={s.label}>{t.fodder.plantationYear}</Text>
                <View style={s.pickerBox}>
                  <Picker selectedValue={plantYear} onValueChange={(v) => setPlantYear(v ? Number(v) : null)} style={s.picker} dropdownIconColor="#000">
                    <Picker.Item label={t.fodder.chooseYear} value={null} color="#666" />
                    {years.map((y) => (
                      <Picker.Item key={y} label={String(y)} value={y} color="#000" />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.expectedHarvestDate}</Text>
              <TouchableOpacity style={[s.input, { flexDirection: "row", alignItems: "center", gap: 8 }]} onPress={() => setShowDatePicker(true)}>
                <Ionicons name="calendar" size={18} color={FODDER_GREEN} />
                <Text style={{ color: harvestDate ? "#000" : "#999" }}>{harvestDate || t.fodder.selectDate}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={harvestDate ? new Date(harvestDate) : new Date()}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={(e, date) => {
                    setShowDatePicker(Platform.OS === "ios");
                    if (e.type === "set" && date) setHarvestDate(toIsoDate(date));
                  }}
                />
              )}
            </View>
          </View>

          {/* Price & services */}
          <View style={s.card}>
            <Text style={s.cardTitle}>{t.fodder.priceTitle}</Text>
            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.priceBasis}</Text>
              {segment<PriceBasis>(priceBasis, [
                { value: "tonne", label: t.fodder.tonne },
                { value: "acre", label: t.fodder.acre },
              ], setPriceBasis)}
            </View>
            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.price}</Text>
              <TextInput style={s.input} value={price} onChangeText={(v) => setPrice(sanitizeDecimalInput(v))} keyboardType="decimal-pad" placeholder={t.fodder.enterPrice} placeholderTextColor="#999" />
            </View>

            <View style={s.switchRow}>
              <Text style={s.switchLabel}>{t.fodder.harvestingIncluded}</Text>
              <Switch value={harvesting} onValueChange={setHarvesting} trackColor={{ true: FODDER_GREEN, false: "#ccc" }} />
            </View>
            {harvesting && (
              <View style={s.inputGroup}>
                <Text style={s.label}>{interpolate(t.fodder.harvestingCost, { basis: basisWord })}</Text>
                <TextInput style={s.input} value={harvestingCost} onChangeText={(v) => setHarvestingCost(sanitizeDecimalInput(v))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#999" />
              </View>
            )}

            <View style={s.switchRow}>
              <Text style={s.switchLabel}>{t.fodder.transportationNeeded}</Text>
              <Switch value={transport} onValueChange={setTransport} trackColor={{ true: FODDER_GREEN, false: "#ccc" }} />
            </View>
            {transport && (
              <View style={s.inputGroup}>
                <Text style={s.label}>{t.fodder.transportCharge}</Text>
                <TextInput style={s.input} value={transportCharge} onChangeText={(v) => setTransportCharge(sanitizeDecimalInput(v))} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#999" />
              </View>
            )}

            <View style={s.inputGroup}>
              <Text style={s.label}>{t.fodder.description}</Text>
              <TextInput style={[s.input, s.multiline]} value={description} onChangeText={setDescription} placeholder={t.fodder.enterDescription} placeholderTextColor="#999" multiline />
            </View>
          </View>

          <TouchableOpacity style={[s.primaryBtn, submitting && s.primaryBtnDisabled]} onPress={handleSubmit} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Ionicons name="leaf" size={20} color="#fff" />}
            <Text style={s.primaryBtnText}>{t.fodder.submitListing}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default AddFodder;
