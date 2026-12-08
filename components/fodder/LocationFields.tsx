import React, { useEffect, useState } from "react";
import { View, Text, TextInput } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { fodderService } from "@/services/fodder-service";
import { useTranslation } from "@/hooks/useTranslation";
import { fodderStyles as s } from "./styles";

export interface LocationValue {
  district: string;
  tehsil: string;
  village: string;
}

interface Props {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
}

// District / tehsil / village dropdowns from the MahaVillage table.
// Falls back to plain text fields if the list cannot be loaded.
const LocationFields: React.FC<Props> = ({ value, onChange }) => {
  const { t } = useTranslation();
  const [districts, setDistricts] = useState<string[]>([]);
  const [tehsils, setTehsils] = useState<string[]>([]);
  const [villages, setVillages] = useState<string[]>([]);

  useEffect(() => {
    fodderService.getLocations().then(setDistricts);
  }, []);

  useEffect(() => {
    setTehsils([]);
    if (value.district && districts.length) {
      fodderService.getLocations(value.district).then(setTehsils);
    }
  }, [value.district, districts.length]);

  useEffect(() => {
    setVillages([]);
    if (value.district && value.tehsil && districts.length) {
      fodderService.getLocations(value.district, value.tehsil).then(setVillages);
    }
  }, [value.district, value.tehsil, districts.length]);

  const field = (
    label: string,
    current: string,
    options: string[],
    placeholder: string,
    textPlaceholder: string,
    set: (v: string) => void
  ) => (
    <View style={s.inputGroup}>
      <Text style={s.label}>{label}</Text>
      {options.length > 0 ? (
        <View style={s.pickerBox}>
          <Picker selectedValue={current} onValueChange={(v) => set(String(v ?? ""))} style={s.picker} dropdownIconColor="#000">
            <Picker.Item label={placeholder} value="" color="#666" />
            {options.map((o) => (
              <Picker.Item key={o} label={o} value={o} color="#000" />
            ))}
          </Picker>
        </View>
      ) : (
        <TextInput
          style={s.input}
          value={current}
          onChangeText={set}
          placeholder={textPlaceholder}
          placeholderTextColor="#999"
        />
      )}
    </View>
  );

  return (
    <View>
      {field(t.fodder.district, value.district, districts, t.fodder.chooseDistrict, t.fodder.enterDistrict, (district) =>
        onChange({ district, tehsil: "", village: "" })
      )}
      {field(t.fodder.tehsil, value.tehsil, tehsils, t.fodder.chooseTehsil, t.fodder.enterTehsil, (tehsil) =>
        onChange({ ...value, tehsil, village: "" })
      )}
      {field(t.fodder.village, value.village, villages, t.fodder.chooseVillage, t.fodder.enterVillage, (village) =>
        onChange({ ...value, village })
      )}
    </View>
  );
};

export default LocationFields;
