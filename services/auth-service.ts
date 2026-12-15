/**
 * Authentication Service (TypeScript) - v2
 * Handles user authentication, registration, and session management.
 * Updated to match the specific API contract for login and registration.
 */

import {
  apiWithRetry,
  setAuthToken,
  getStoredToken,
  clearAuthToken,
  APIError,
  HTTP_STATUS,
} from "./api-pro";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { decode } from "base-64";

// ========================================================================
// Type Definitions - UPDATED
// ========================================================================

// The canonical User object used throughout the application.
// NOTE: The user ID from the API is a string (UUID).
export interface User {
  id: string; // Changed from number to string
  username: string;
  job: "consumer" | "farmer" | "retailer";
}

// The shape of the JWT payload after decoding.
interface JWTPayload {
  token_type: string;
  exp: number;
  iat: number;
  jti: string;
  user_id: string; // API returns user_id as a string
}

// --- Registration Types ---
export interface RegistrationData {
  username: string;
  password: string;
  job: "consumer" | "farmer" | "retailer";
  email?: string | undefined;
  mobile?: string | undefined;
  latitude?: number | undefined;
  longitude?: number | undefined;
}
// Models the nested `data` object in the successful registration response.
interface ApiRegisterData {
  id: string;
  username: string;
  email: string;
  mobile: string | null;
  job: string | null; // API might return empty string
}
// Models the entire API response for registration.
interface ApiRegisterResponse {
  status: "success" | "error";
  message: string;
  data: ApiRegisterData;
}
// The simplified response from our service's register method.
interface RegistrationServiceResponse {
  success: boolean;
  message: string;
  data?: ApiRegisterData;
}

// --- Login Types ---
// Models the entire API response for a successful login.
interface ApiLoginResponse {
  status: "success" | "error";
  message: string;
  user_id: string;
  username: string;
  access: string;
  refresh: string;
}
// The response from our service's login method.
interface LoginServiceResponse {
  user: User;
  token: string;
  refreshToken: string;
  message: string;
}

type AuthStateListener = (user: User | null) => void;

// ========================================================================
// MOCK: userService - UPDATED
// ========================================================================
const userService = {
  // The mock is updated to accept a string ID, matching our User interface.
  updateUser: async (
    userId: string,
    updateData: Partial<User>
  ): Promise<User> => {
    console.warn("Using MOCK userService.updateUser");
    const response = await apiWithRetry.patch<User>(
      `/users/${userId}/`,
      updateData
    );
    return response.data;
  },
};
// ========================================================================

// State management remains the same
let currentUser: User | null = null;
let authStateListeners: AuthStateListener[] = [];
// ... (addAuthStateListener and notifyAuthStateChange are unchanged)
const addAuthStateListener = (listener: AuthStateListener): (() => void) => {
  authStateListeners.push(listener);
  return () =>
    (authStateListeners = authStateListeners.filter((l) => l !== listener));
};
const notifyAuthStateChange = (user: User | null): void => {
  currentUser = user;
  authStateListeners.forEach((listener) => listener(user));
};
// ========================================================================

class AuthService {
  /**
   * Register a new user.
   * UPDATED to match POST /api/register/ response.
   */
  async register(
    userData: RegistrationData
  ): Promise<RegistrationServiceResponse> {
    try {
      // Input validation remains the same
      if (!userData.username || !userData.password || !userData.job) {
        throw new APIError(
          "Username, password, and job are required",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const response = await apiWithRetry.post<ApiRegisterResponse>(
        "/register/",
        {
          username: userData.username,
          password: userData.password,
          email: userData.email,
          mobile: userData.mobile,
          job: userData.job,
          latitude: userData.latitude,
          longitude: userData.longitude,
        }
      );

      if (response.data.status !== "success") {
        throw new APIError(
          response.data.message || "Registration failed",
          HTTP_STATUS.BAD_REQUEST,
          response.data
        );
      }

      await AsyncStorage.setItem("user_job", userData.job);
      if (__DEV__)
        console.log("✅ Registration successful:", response.data.message);

      return {
        success: true,
        message: response.data.message,
        data: response.data.data,
      };
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error instanceof APIError) throw error;
      throw new APIError(
        error.data?.message || "Registration failed",
        error.status || 500,
        error.data
      );
    }
  }

  /**
   * Login user with username and password.
   * UPDATED to match POST /api/login/ response.
   */
  async login(
    username: string,
    password: string
  ): Promise<LoginServiceResponse> {
    try {
      if (!username || !password) {
        throw new APIError(
          "Username and password are required",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      // Use the correct '/login/' endpoint. Accept both custom format (status, username)
      // and standard JWT format (access + refresh only).
      const response = await apiWithRetry.post<ApiLoginResponse>("/login/", {
        username,
        password,
      });

      const data = response.data as unknown as Record<string, unknown>;
      const access = data.access as string | undefined;
      const refresh = data.refresh as string | undefined;
      const apiUsername = data.username as string | undefined;
      const status = data.status as string | undefined;
      const message = data.message as string | undefined;

      // Accept if we have an access token (many backends return only access/refresh, no "status")
      if (!access) {
        throw new APIError(
          message || (data.detail as string) || "Login failed",
          HTTP_STATUS.UNAUTHORIZED,
          response.data
        );
      }
      if (status === "error") {
        throw new APIError(
          message || (data.detail as string) || "Login failed",
          HTTP_STATUS.UNAUTHORIZED,
          response.data
        );
      }

      await setAuthToken(access);
      if (refresh) await AsyncStorage.setItem("refresh_token", refresh as string);

      const payload: JWTPayload = JSON.parse(decode(access.split(".")[1]!));
      const storedJob = await AsyncStorage.getItem("user_job");
      // Username from API, JWT payload, or form input (backends often omit username in response)
      const usernameToStore =
        apiUsername || (payload as any).username || payload.user_id || username || "User";
      await AsyncStorage.setItem("username", usernameToStore);

      // Preserve retailer; backend may only have consumer/farmer, so use stored job from signup
      const job =
        storedJob === "consumer" || storedJob === "retailer"
          ? storedJob
          : storedJob === "farmer"
            ? "farmer"
            : "consumer";

      const user: User = {
        id: payload.user_id,
        username: usernameToStore,
        job: job as User["job"],
      };

      notifyAuthStateChange(user);
      if (__DEV__)
        console.log("✅ User logged in successfully:", user.username);

      return {
        user,
        token: access,
        refreshToken: refresh ?? "",
        message: "Login successful",
      };
    } catch (error: any) {
      console.error("Login error:", error);
      if (error instanceof APIError) {
        if (error.status === HTTP_STATUS.UNAUTHORIZED) {
          const backendMsg =
            (error.data as any)?.detail ||
            (error.data as any)?.message ||
            (error.data as any)?.error;
          throw new APIError(
            typeof backendMsg === "string" ? backendMsg : "Invalid username or password",
            HTTP_STATUS.UNAUTHORIZED,
            error.data
          );
        }
        throw error;
      }
      throw new APIError("Login failed", error.status || 500, error.data);
    }
  }

  /**
   * Initialize authentication state from stored token.
   * UPDATED to handle string ID and check for empty user_id.
   */
  async initializeAuth(): Promise<User | null> {
    try {
      const token = await getStoredToken();
      if (!token) return null;

      const payload: JWTPayload = JSON.parse(decode(token.split(".")[1]!));

      // More robust checks for a valid token
      if (!payload.user_id || Date.now() >= payload.exp * 1000) {
        if (__DEV__)
          console.log("Token is invalid or expired, clearing session.");
        await this.logout();
        return null;
      }

      const storedJob = await AsyncStorage.getItem("user_job");
      const storedUsername = await AsyncStorage.getItem("username");
      const job =
        storedJob === "consumer" || storedJob === "retailer"
          ? storedJob
          : storedJob === "farmer"
            ? "farmer"
            : "consumer";

      const user: User = {
        id: payload.user_id,
        username: storedUsername || "User",
        job: job as User["job"],
      };

      notifyAuthStateChange(user);
      if (__DEV__) console.log("✅ Token validated, user auto-logged in");
      return user;
    } catch (error) {
      console.error(
        "Auth initialization error, token might be invalid:",
        error
      );
      await this.logout();
      return null;
    }
  }

  // --- Other methods (logout, getCurrentUser, etc.) are largely unchanged ---

  async logout(): Promise<void> {
    try {
      // Clear stored tokens and user data.
      // clearAuthToken also resets the in-memory token, so requests made after
      // logout (e.g. password reset) don't keep sending the old login token.
      await clearAuthToken();
      await AsyncStorage.removeItem("auth_token");
      await AsyncStorage.removeItem("refresh_token");
      await AsyncStorage.removeItem("username");
      await AsyncStorage.removeItem("user_job");

      // Clear current user state
      currentUser = null;
      notifyAuthStateChange(null);

      if (__DEV__) console.log("✅ User logged out successfully");
    } catch (error) {
      console.error("Error during logout:", error);
    }
  }
  getCurrentUser(): User | null {
    return currentUser;
  }
  isAuthenticated(): boolean {
    return currentUser !== null;
  }
  onAuthStateChanged(listener: AuthStateListener): () => void {
    return addAuthStateListener(listener);
  }

  async updateProfile(updateData: Partial<User>): Promise<User> {
    const user = this.getCurrentUser();
    if (!user) {
      throw new APIError("User not authenticated", HTTP_STATUS.UNAUTHORIZED);
    }
    // Note: This relies on the mock being updated to handle a string ID
    const updatedUser = await userService.updateUser(user.id, updateData);
    notifyAuthStateChange(updatedUser);
    if (__DEV__) console.log("🔄 Profile updated successfully");
    return updatedUser;
  }

  /**
   * Request a password reset email.
   * Sends a password reset link to the provided email address.
   */
  async requestPasswordReset(email: string): Promise<{ message: string }> {
    try {
      if (!email || !email.trim()) {
        throw new APIError(
          "Email address is required",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      // Validate email format
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new APIError(
          "Please enter a valid email address",
          HTTP_STATUS.BAD_REQUEST
        );
      }

      const response = await apiWithRetry.post<{ message: string }>(
        "/password_reset/",
        { email }
      );

      if (__DEV__) {
        console.log("✅ Password reset email sent successfully");
      }

      return {
        message: response.data.message || "Password reset email sent successfully",
      };
    } catch (error: any) {
      console.error("Password reset error:", error);
      if (error instanceof APIError) throw error;
      throw new APIError(
        error.data?.message || "Failed to send password reset email",
        error.status || 500,
        error.data
      );
    }
  }
}

const authService = new AuthService();
export default authService;
export { AuthService };
