import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AVAILABLE_OVERLAYS, OverlayId } from "@/constants/mapOverlays";
import { useTranslation } from "@/hooks/useTranslation";

interface MapOverlayTogglesProps {
  activeOverlays: OverlayId[];
  onToggle: (id: OverlayId) => void;
}

const MapOverlayToggles = ({ activeOverlays, onToggle }: MapOverlayTogglesProps) => {
  const { t } = useTranslation();

  if (AVAILABLE_OVERLAYS.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Ionicons name="layers-outline" size={16} color="#1F4E3D" />
        <Text style={styles.title}>{t.map.mapLayers}</Text>
      </View>
      <View style={styles.chipRow}>
        {AVAILABLE_OVERLAYS.map((overlay) => {
          const active = activeOverlays.includes(overlay.id);
          return (
            <TouchableOpacity
              key={overlay.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onToggle(overlay.id)}
              accessibilityRole="switch"
              accessibilityState={{ checked: active }}
            >
              <View style={[styles.dot, { backgroundColor: overlay.color }]} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {t.map[overlay.labelKey]}
              </Text>
              <Ionicons
                name={active ? "eye" : "eye-off-outline"}
                size={14}
                color={active ? "#fff" : "#888"}
              />
            </TouchableOpacity>
          );
        })}
      </View>
      {activeOverlays.length > 0 && (
        <Text style={styles.hint}>{t.map.overlayTapHint}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  titleRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  title: { marginLeft: 6, fontSize: 14, fontWeight: "600", color: "#1F4E3D" },
  chipRow: { flexDirection: "row", flexWrap: "wrap" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#49A760",
    backgroundColor: "#fff",
    marginRight: 8,
    marginBottom: 6,
  },
  chipActive: { backgroundColor: "#49A760" },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 6, borderWidth: 1, borderColor: "#fff" },
  chipText: { fontSize: 13, color: "#1F4E3D", marginRight: 6 },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  hint: { fontSize: 11, color: "#666", marginTop: 2 },
});

export default MapOverlayToggles;
