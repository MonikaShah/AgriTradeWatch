import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { FodderListing } from "@/services/fodder-service";

const STORAGE_KEY = "fodder_cart_v1";

export interface FodderCartItem {
  listing: FodderListing;
  quantity: string; // tonnes or acres, depending on listing.price_basis
  harvestingRequired: boolean;
  transportationRequired: boolean;
}

interface FodderCartContextValue {
  items: FodderCartItem[];
  count: number;
  isInCart: (listingId: number) => boolean;
  addToCart: (listing: FodderListing) => void;
  updateItem: (listingId: number, changes: Partial<Omit<FodderCartItem, "listing">>) => void;
  removeFromCart: (listingId: number) => void;
  clearCart: () => void;
}

const FodderCartContext = createContext<FodderCartContextValue | null>(null);

export const FodderCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<FodderCartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setItems(parsed);
        }
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => undefined);
  }, [items, loaded]);

  const isInCart = useCallback(
    (listingId: number) => items.some((i) => i.listing.id === listingId),
    [items]
  );

  const addToCart = useCallback((listing: FodderListing) => {
    setItems((prev) =>
      prev.some((i) => i.listing.id === listing.id)
        ? prev
        : [
            ...prev,
            {
              listing,
              quantity: "",
              harvestingRequired: false,
              transportationRequired: false,
            },
          ]
    );
  }, []);

  const updateItem = useCallback(
    (listingId: number, changes: Partial<Omit<FodderCartItem, "listing">>) => {
      setItems((prev) =>
        prev.map((i) => (i.listing.id === listingId ? { ...i, ...changes } : i))
      );
    },
    []
  );

  const removeFromCart = useCallback((listingId: number) => {
    setItems((prev) => prev.filter((i) => i.listing.id !== listingId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({ items, count: items.length, isInCart, addToCart, updateItem, removeFromCart, clearCart }),
    [items, isInCart, addToCart, updateItem, removeFromCart, clearCart]
  );

  return <FodderCartContext.Provider value={value}>{children}</FodderCartContext.Provider>;
};

export const useFodderCart = (): FodderCartContextValue => {
  const ctx = useContext(FodderCartContext);
  if (!ctx) throw new Error("useFodderCart must be used inside FodderCartProvider");
  return ctx;
};
