
import React, {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef,
    ReactNode,
} from "react";
import { Alert, AppState } from "react-native";
import { getMandatoryLocation } from "@/components/getLocation";
import { networkManager, addNetworkListener, refreshNetworkStatus } from "@/utils/networkUtils";
import authService, { User } from "@/services/auth-service";
import { JSX } from "react/jsx-runtime";

// ========================================================================
// Type Definitions
// ========================================================================

/**
 * Defines the structure for location data.
 */
interface Location {
    latitude: number;
    longitude: number;
    accuracy?: number;
    timestamp?: number;
}

/**
 * The contract for the context value. This is the single source of truth
 * for the data and actions provided to the entire application.
 */
interface GlobalContextType {
    // Core State
    isLoading: boolean;
    isLogged: boolean;
    isOnline: boolean;
    mainUser: User | null;
    currentLocation: Location | null;

    // Derived State (Strictly typed, no 'guest')
    userRole: 'consumer' | 'farmer' | 'retailer' | null;

    // Actions / Methods
    logout: () => Promise<void>;
    requireAuthentication: <T>(callback: () => T) => T | null;
    updateUserProfile: (user: User) => void;
    refreshLocation: () => Promise<Location | null>;

    // Exposed Setters (use with caution)
    setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

// ========================================================================
// Context Creation & Custom Hook
// ========================================================================

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

/**
 * Custom hook to consume the GlobalContext.
 * This is the recommended way for components to access global state.
 * It ensures the hook is used within a component wrapped by GlobalProvider.
 */
export const useGlobal = (): GlobalContextType => {
    const context = useContext(GlobalContext);
    if (context === undefined) {
        throw new Error("useGlobal must be used within a GlobalProvider");
    }
    return context;
};

// ========================================================================
// Provider Component
// ========================================================================

interface GlobalProviderProps {
    children: ReactNode;
}

export const GlobalProvider = ({ children }: GlobalProviderProps): JSX.Element => {
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [isLogged, setIsLogged] = useState<boolean>(false);
    const [isOnline, setIsOnline] = useState<boolean>(true);
    const [mainUser, setMainUser] = useState<User | null>(null);
    const [currentLocation, setCurrentLocation] = useState<Location | null>(null);

    // Ref to prevent duplicate location requests
    const hasRequestedLocationRef = useRef<boolean>(false);

    // --- Effects ---

    // Effect 1: Initialize session and listen for all authentication changes.
    useEffect(() => {
        // The listener is the single source of truth for auth-related state changes.
        const unsubscribe = authService.onAuthStateChanged((user) => {
            console.log('🔄 Auth state changed:', { user, isLogged: !!user });
            setMainUser(user);
            setIsLogged(!!user);
        });

        const initialize = async () => {
            setIsLoading(true);
            try {
                // This will trigger the listener above if a valid session is found.
                await authService.initializeAuth();
            } catch (error) {
                console.error("Critical error during session initialization:", error);
                // Ensure user is logged out if initialization fails for any reason.
                await authService.logout();
            } finally {
                setIsLoading(false);
            }
        };

        initialize();

        // Cleanup the listener when the provider unmounts.
        return () => unsubscribe();
    }, []);

    // Effect 2: Fetch fresh profile data when user is logged in
    useEffect(() => {
        const fetchFreshProfile = async () => {
            if (isLogged && mainUser) {
                try {
                    console.log('🔄 Fetching fresh profile data on login...');
                    const { default: profileService } = await import('@/services/profile-service');
                    const freshProfile = await profileService.getProfile();
                    console.log('✅ Fresh profile fetched:', freshProfile);
                    // Preserve retailer role from auth; API may return consumer for retailer accounts
                    const preservedJob =
                        mainUser.job === 'retailer'
                            ? 'retailer'
                            : (freshProfile.job ?? mainUser.job);
                    setMainUser({
                        ...freshProfile,
                        id: mainUser.id,
                        username: freshProfile.username ?? mainUser.username,
                        job: preservedJob as User['job'],
                    });
                } catch (error) {
                    console.error('⚠️ Failed to fetch fresh profile:', error);
                    // Keep using the cached user data if profile fetch fails
                }
            }
        };

        fetchFreshProfile();
    }, [isLogged, mainUser?.id]);

    // Effect 3: Monitor network status.
    useEffect(() => {
        const setInitialStatus = async () => {
            const status = await networkManager.getNetworkStatus();
            setIsOnline(status.isConnected);
        };

        setInitialStatus();

        const unsubscribe = addNetworkListener((status: { isConnected: boolean | ((prevState: boolean) => boolean); }) => {
            setIsOnline(status.isConnected);
        });

        // Listen for app state changes to refresh network status
        const handleAppStateChange = async (nextAppState: string) => {
            if (nextAppState === 'active') {
                // Refresh network status when app becomes active
                console.log('App became active, refreshing network status...');
                await refreshNetworkStatus();
            }
        };

        const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

        return () => {
            unsubscribe();
            appStateSubscription?.remove();
        };
    }, []);

    // Effect 4: Get the location on app start, and again whenever the app comes
    // back to the foreground without one (e.g. after the user enabled GPS or
    // granted permission in Settings).
    const isFetchingLocationRef = useRef<boolean>(false);

    const refreshLocation = useCallback(async (): Promise<Location | null> => {
        if (isFetchingLocationRef.current) return null;
        isFetchingLocationRef.current = true;
        try {
            const location = await getMandatoryLocation();
            if (location && location.coords) {
                const contextLocation: Location = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    ...(location.coords.accuracy != null && { accuracy: location.coords.accuracy }),
                    timestamp: location.timestamp || Date.now(),
                };
                setCurrentLocation(contextLocation);
                return contextLocation;
            }
            return null;
        } catch (error) {
            console.warn("Location permission was denied or failed to retrieve.", error);
            return null;
        } finally {
            isFetchingLocationRef.current = false;
        }
    }, []);

    useEffect(() => {
        if (!hasRequestedLocationRef.current) {
            hasRequestedLocationRef.current = true;
            refreshLocation();
        }
    }, [refreshLocation]);

    const currentLocationRef = useRef<Location | null>(null);
    currentLocationRef.current = currentLocation;

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active' && !currentLocationRef.current) {
                refreshLocation();
            }
        });
        return () => subscription.remove();
    }, [refreshLocation]);

    // --- Memoized Callbacks & Derived State ---

    const logout = useCallback(async () => {
        try {
            await authService.logout();
            // State updates (isLogged, mainUser) are handled automatically
            // by the onAuthStateChanged listener, keeping logic centralized.
        } catch (error) {
            console.error("Error during logout:", error);
        }
    }, []);

    const requireAuthentication = useCallback(<T,>(callback: () => T): T | null => {
        if (!isLogged) {
            Alert.alert('Authentication Required', 'Please login to access this feature.');
            return null;
        }
        return callback();
    }, [isLogged]);

    const updateUserProfile = useCallback((user: User) => {
        console.log('🔄 Updating user profile in global context:', user);
        setMainUser(user);
    }, []);

    // Derived state for user role. It's null if no user is logged in.
    const userRole = mainUser ? mainUser.job : null;

    // --- Context Value ---

    const contextValue: GlobalContextType = {
        isLoading,
        isLogged,
        isOnline,
        mainUser,
        currentLocation,
        userRole,
        logout,
        requireAuthentication,
        updateUserProfile,
        refreshLocation,
        setIsLoading,
    };

    return (
        <GlobalContext.Provider value={contextValue}>
            {children}
        </GlobalContext.Provider>
    );
};