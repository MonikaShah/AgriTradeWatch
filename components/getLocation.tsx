import React from "react";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Alert,
  BackHandler,
  Linking,
  Platform,
  View,
  Text,
  ActivityIndicator,
} from "react-native";
import { useTranslation } from "@/hooks/useTranslation";
import { getCurrentTranslations as tr } from "@/context/language-provider";

// ---------- Constants ----------
const LOCATION_PERMISSION_REQUESTED_KEY = "@location_permission_requested";

// ---------- Types ----------
interface LocationPermissionLoadingProps {
  message?: string;
}

type LocationSuccessCallback = (location: Location.LocationObject) => void;
type LocationErrorCallback = (error: unknown) => void;
type SetCurrentLocation = (location: Location.LocationObject) => void;

// ---------- Loading screen ----------
export const LocationPermissionLoading: React.FC<
  LocationPermissionLoadingProps
> = ({ message }) => {
  const { t } = useTranslation();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#eafbe7",
        padding: 20,
      }
      }
    >
      <Text
        style={
          {
            fontSize: 18,
            fontWeight: "bold",
            color: "#1F4E3D",
            textAlign: "center",
            marginBottom: 20,
          }
        }
      >
        MandiGo
      </Text>
      < Text
        style={{
          fontSize: 16,
          color: "#49A760",
          textAlign: "center",
          marginBottom: 30,
        }}
      >
        {message ?? t.ui.requestingLocation}
      </Text>
      < ActivityIndicator size="large" color="#49A760" />
      <Text
        style={
          {
            fontSize: 14,
            color: "#666",
            textAlign: "center",
            marginTop: 20,
          }
        }
      >
        {t.ui.allowLocationToContinue}
      </Text>
    </View>
  );
};

// ---------- Robust position fetch ----------
const POSITION_TIMEOUT_MS = 15000;
const LAST_KNOWN_MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes

const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T | null> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise
      .then((value) => { clearTimeout(timer); resolve(value); })
      .catch(() => { clearTimeout(timer); resolve(null); });
  });

/**
 * Gets the device position without hanging forever.
 * 1. Checks that device location services (GPS) are switched on.
 * 2. Uses a recent cached position if one exists (instant).
 * 3. Otherwise asks for a fresh fix with Balanced accuracy and a 15 s timeout
 *    (High accuracy often never resolves indoors on Android).
 * 4. Falls back to any cached position if the fresh fix times out.
 */
export const fetchPositionWithFallback = async (): Promise<Location.LocationObject | null> => {
  const servicesOn = await Location.hasServicesEnabledAsync().catch(() => true);
  if (!servicesOn) {
    if (Platform.OS === "android") {
      // Shows the system "Turn on location?" dialog
      await Location.enableNetworkProviderAsync().catch(() => undefined);
    }
    if (!(await Location.hasServicesEnabledAsync().catch(() => false))) {
      return null;
    }
  }

  const recent = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }).catch(() => null);
  if (recent) return recent;

  const fresh = await withTimeout(
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
    POSITION_TIMEOUT_MS
  );
  if (fresh) return fresh;

  return Location.getLastKnownPositionAsync().catch(() => null);
};

// ---------- Exit app ----------
const exitApp = (): void => {
  if (Platform.OS === "android") {
    BackHandler.exitApp();
  } else {
    // iOS does not allow programmatic exit; throwing here used to crash the app.
    // Do nothing and let the user continue with limited features.
  }
};

// ---------- Permission persistence helpers ----------
const markPermissionRequested = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(LOCATION_PERMISSION_REQUESTED_KEY, "true");
  } catch (error) {
    console.warn("Failed to persist permission state:", error);
  }
};

const hasAlreadyRequestedPermission = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(LOCATION_PERMISSION_REQUESTED_KEY);
    return value === "true";
  } catch (error) {
    console.warn("Failed to read permission state:", error);
    return false;
  }
};

// Clear the persisted state (useful for testing or reset scenarios)
export const resetLocationPermissionState = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(LOCATION_PERMISSION_REQUESTED_KEY);
  } catch (error) {
    console.warn("Failed to reset permission state:", error);
  }
};

// ---------- Open device settings ----------
const openLocationSettings = (): void => {
  if (Platform.OS === "ios") {
    Linking.openURL("app-settings:");
  } else {
    Linking.openSettings();
  }
};

// ---------- Mandatory location permission ----------
export const getMandatoryLocation = async (
  onSuccess?: LocationSuccessCallback,
  onError?: LocationErrorCallback,
  setCurrentLocation?: SetCurrentLocation
): Promise<Location.LocationObject | null> => {
  try {
    // First check if we already have permission
    let { status } = await Location.getForegroundPermissionsAsync();

    // Only request if we don't have permission AND we haven't requested before
    if (status !== "granted") {
      const alreadyRequested = await hasAlreadyRequestedPermission();

      if (!alreadyRequested) {
        // First time requesting - show the system dialog
        console.log("First time requesting location permission...");
        await markPermissionRequested();
        const result = await Location.requestForegroundPermissionsAsync();
        status = result.status;
      } else {
        console.log("Permission was already requested before, skipping system dialog");
      }
    }

    if (status !== "granted") {
      // Permission denied - show alert to open settings (no recursive call)
      Alert.alert(
        tr().ui.locationPermissionTitle,
        tr().ui.locationPermissionMessage,
        [
          {
            text: tr().ui.openSettings,
            onPress: openLocationSettings,
            style: "default",
          },
          {
            text: tr().ui.exitApp,
            onPress: () => {
              console.log("User chose to exit app due to denied location permission");
              exitApp();
            },
            style: "destructive",
          },
        ],
        { cancelable: false }
      );

      if (onError) onError("Permission denied");
      return null;
    }

    console.log("Location permission granted, fetching current position...");
    const location = await fetchPositionWithFallback();
    if (!location) {
      Alert.alert(
        tr().ui.locationUnavailableTitle,
        tr().ui.locationUnavailableMessage,
        [
          { text: tr().ui.openSettings, onPress: openLocationSettings },
          { text: tr().common.ok, style: "cancel" },
        ]
      );
      if (onError) onError("Location unavailable");
      return null;
    }

    console.log("Location obtained successfully:", location.coords);
    if (setCurrentLocation) setCurrentLocation(location);
    if (onSuccess) onSuccess(location);

    return location;
  } catch (error: unknown) {
    console.error("Error fetching location:", error);

    if (
      error instanceof Error &&
      (error.message?.includes("Location permission") ||
        error.message?.includes("denied"))
    ) {
      Alert.alert(
        tr().ui.locationPermissionErrorTitle,
        tr().ui.locationPermissionErrorMessage,
        [
          {
            text: tr().ui.openSettings,
            onPress: openLocationSettings,
            style: "default",
          },
          {
            text: tr().ui.exitApp,
            onPress: () => exitApp(),
            style: "destructive",
          },
        ],
        { cancelable: false }
      );
    } else {
      // GPS/network error - offer to open settings (no recursive retry)
      Alert.alert(
        tr().ui.locationErrorTitle,
        tr().ui.locationGpsFailed,
        [
          {
            text: tr().ui.openSettings,
            onPress: openLocationSettings,
            style: "default",
          },
          {
            text: tr().common.cancel,
            style: "cancel",
          },
        ],
        { cancelable: true }
      );
    }

    if (onError) onError(error);
    return null;
  }
};

// ---------- Optional location fetch ----------
export const getLocation = async (
  onSuccess?: LocationSuccessCallback,
  onError?: LocationErrorCallback,
  setCurrentLocation?: SetCurrentLocation
): Promise<Location.LocationObject | null> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      if (onError) onError("Permission denied");
      return null;
    }
    const location = await Location.getCurrentPositionAsync({});
    if (setCurrentLocation) setCurrentLocation(location);
    if (onSuccess) onSuccess(location);
    return location;
  } catch (error: unknown) {
    console.error("Error fetching location:", error);
    if (onError) onError(error);
    return null;
  }
};