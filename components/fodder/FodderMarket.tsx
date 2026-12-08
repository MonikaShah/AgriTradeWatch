import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { fodderService, FodderListing, toNumber } from "@/services/fodder-service";
import { useFodderCart } from "@/context/fodder-cart-provider";
import { useGlobal } from "@/context/global-provider";
import { useTranslation } from "@/hooks/useTranslation";
import { formatRupees } from "@/utils/fodder";
import { fodderStyles as s, FODDER_GREEN, FODDER_GREEN_DARK, FODDER_LIGHT } from "./styles";

interface Props {
  onOpenCart: () => void;
}

const FodderMarket: React.FC<Props> = ({ onOpenCart }) => {
  const { t, interpolate } = useTranslation();
  const { addToCart, isInCart, count } = useFodderCart();
  const { mainUser } = useGlobal();
  const [listings, setListings] = useState<FodderListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    const res = await fodderService.getListings();
    if (res.success) setListings((res.data ?? []).filter((l) => l.is_active !== false));
    else setError(res.error ?? "Error");
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const renderItem = ({ item }: { item: FodderListing }) => {
    const basisLabel = item.price_basis === "acre" ? t.fodder.perAcre : t.fodder.perTonne;
    const inCart = isInCart(item.id);
    const isOwn = item.is_own ?? (!!mainUser?.id && String(item.seller_id) === String(mainUser.id));
    const area = toNumber(item.sugarcane_area_acres);
    const place = [item.village, item.tehsil, item.district].filter(Boolean).join(", ");
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={s.flex1}>
            <Text style={styles.crop}>
              🌾 {item.crop_name}
              {item.variety ? ` · ${item.variety}` : ""}
            </Text>
            {item.seller_name ? (
              <Text style={s.muted}>
                {t.fodder.seller}: {item.seller_name}
              </Text>
            ) : null}
          </View>
          <View style={styles.priceBox}>
            <Text style={styles.price}>{formatRupees(toNumber(item.price))}</Text>
            <Text style={styles.priceBasis}>{basisLabel}</Text>
          </View>
        </View>

        <Text style={styles.meta}>
          📍 {place || "-"} ({item.available_at === "home" ? t.fodder.availableAtHome : t.fodder.availableAtFarm})
        </Text>
        <Text style={styles.meta}>
          {area ? `📐 ${area} ${t.fodder.acres} · ` : ""}⚖️ {toNumber(item.expected_tonnes)} {t.fodder.tonnes}
        </Text>
        {item.expected_harvest_date ? (
          <Text style={styles.meta}>
            🗓️ {interpolate(t.fodder.harvestOn, { date: item.expected_harvest_date })}
          </Text>
        ) : null}

        <View style={styles.tags}>
          {item.harvesting_included ? (
            <Text style={styles.tag}>
              ✂️ {t.fodder.harvestingAvailable}
              {toNumber(item.harvesting_cost) ? ` · ${formatRupees(toNumber(item.harvesting_cost))} ${basisLabel}` : ""}
            </Text>
          ) : null}
          {item.transportation_needed ? (
            <Text style={styles.tag}>
              🚚 {t.fodder.transportAvailable}
              {toNumber(item.transportation_charge_per_km)
                ? ` · ${formatRupees(toNumber(item.transportation_charge_per_km))}/${t.fodder.km}`
                : ""}
            </Text>
          ) : null}
        </View>

        {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}

        {isOwn ? (
          <Text style={[s.muted, styles.own]}>{t.fodder.ownListing}</Text>
        ) : (
          <TouchableOpacity
            style={[styles.cartBtn, inCart && styles.cartBtnDone]}
            onPress={() => (inCart ? onOpenCart() : addToCart(item))}
            activeOpacity={0.8}
          >
            <Ionicons name={inCart ? "checkmark-circle" : "cart"} size={18} color={inCart ? FODDER_GREEN : "#fff"} />
            <Text style={[styles.cartBtnText, inCart && styles.cartBtnTextDone]}>
              {inCart ? t.fodder.inCart : t.fodder.addToCart}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={s.empty}>
        <ActivityIndicator size="large" color={FODDER_GREEN} />
        <Text style={s.emptyText}>{t.fodder.loadingListings}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={s.empty}>
        <Ionicons name="alert-circle" size={56} color="#ff6b6b" />
        <Text style={s.emptyText}>{error}</Text>
        <TouchableOpacity style={[s.secondaryBtn, styles.retry]} onPress={() => load()}>
          <Text style={s.secondaryBtnText}>{t.common.retry}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={s.flex1}>
      <View style={styles.topBar}>
        <Text style={styles.topTitle}>{interpolate(t.fodder.listingsCount, { count: listings.length })}</Text>
        <TouchableOpacity style={styles.viewCart} onPress={onOpenCart}>
          <Ionicons name="cart" size={18} color="#fff" />
          <Text style={styles.viewCartText}>{interpolate(t.fodder.viewCart, { count })}</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={listings}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} colors={[FODDER_GREEN]} />}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="leaf-outline" size={56} color="#ccc" />
            <Text style={s.emptyText}>{t.fodder.noListings}</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topTitle: { fontSize: 15, fontWeight: "700", color: FODDER_GREEN_DARK },
  viewCart: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: FODDER_GREEN,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  viewCartText: { color: "#fff", fontWeight: "700" },
  list: { paddingHorizontal: 16, paddingBottom: 120 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  crop: { fontSize: 16, fontWeight: "700", color: "#222" },
  priceBox: { alignItems: "flex-end" },
  price: { fontSize: 17, fontWeight: "700", color: FODDER_GREEN_DARK },
  priceBasis: { fontSize: 12, color: "#666" },
  meta: { fontSize: 13, color: "#444", marginTop: 3 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  tag: {
    fontSize: 12,
    color: FODDER_GREEN_DARK,
    backgroundColor: FODDER_LIGHT,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
  },
  desc: { fontSize: 13, color: "#555", marginTop: 8 },
  own: { marginTop: 10, fontStyle: "italic" },
  cartBtn: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    backgroundColor: FODDER_GREEN,
    borderRadius: 8,
    paddingVertical: 10,
  },
  cartBtnDone: { backgroundColor: "#fff", borderWidth: 1, borderColor: FODDER_GREEN },
  cartBtnText: { color: "#fff", fontWeight: "700" },
  cartBtnTextDone: { color: FODDER_GREEN },
  retry: { marginTop: 16, paddingHorizontal: 24 },
});

export default FodderMarket;
