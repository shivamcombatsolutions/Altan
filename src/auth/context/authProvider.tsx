import { useEffect, useReducer, useCallback, useMemo } from "react";
import { AuthContext } from "./authContext";
import { authReducer, initialAuthState } from "./authReducer";
import {
  LoginCredentials,
  RegisterCredentials,
  AuthContextType,
} from "../types/auth.types";
import { authService } from "../services/auth.service";
import {
  getAccessToken,
  isValidToken,
  clearSession,
} from "../utils/security.utils";
import { handleAuthError } from "../utils/error.utils";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialAuthState);

  const clearAppDraftData = useCallback(() => {
    localStorage.removeItem("atlan_app_data");
  }, []);

  // Initialize authentication state
  const initialize = useCallback(async () => {
    dispatch({ type: "INITIALIZE_START" });

    try {
      const accessToken = getAccessToken();

      if (accessToken && isValidToken(accessToken)) {
        // Initialize axios interceptors
        authService.initializeInterceptors();

        try {
          // Try to get current user data from API
          const user = await authService.getCurrentUser();

          dispatch({
            type: "INITIALIZE_SUCCESS",
            payload: { user },
          });
        } catch (apiError: any) {
          clearSession();
          dispatch({
            type: "INITIALIZE_SUCCESS",
            payload: { user: null },
          });
        }
      } else {
        // Clear invalid session
        clearSession();
        dispatch({
          type: "INITIALIZE_SUCCESS",
          payload: { user: null },
        });
      }
    } catch (error: any) {
      console.error("Auth initialization error:", error);
      clearSession();
    }
  }, []);

  // Login method
  const login = useCallback(
    async (credentials: LoginCredentials) => {
      dispatch({ type: "LOGIN_START" });

      try {
        const { user } = await authService.login(credentials);
        clearAppDraftData();

        dispatch({
          type: "LOGIN_SUCCESS",
          payload: { user },
        });
      } catch (error: any) {
        const authError = handleAuthError(error);
        const displayMessage =
          authError?.message || "Something went wrong. Please try again.";

        dispatch({
          type: "LOGIN_FAILURE",
          payload: { error: displayMessage },
        });

        throw new Error(displayMessage);
      }
    },
    [clearAppDraftData],
  );

  const staffLogin = useCallback(
    async (credentials: LoginCredentials) => {
      dispatch({ type: "LOGIN_START" });

      try {
        const { user } = await authService.staffLogin(credentials);
        clearAppDraftData();

        dispatch({
          type: "LOGIN_SUCCESS",
          payload: { user },
        });
      } catch (error: any) {
        const authError = handleAuthError(error);
        const displayMessage =
          authError?.message || "Something went wrong. Please try again.";

        dispatch({
          type: "LOGIN_FAILURE",
          payload: { error: displayMessage },
        });

        throw new Error(displayMessage);
      }
    },
    [clearAppDraftData],
  );

  // Register method
  const register = useCallback(
    async (credentials: RegisterCredentials) => {
      dispatch({ type: "REGISTER_START" });

      try {
        const { user } = await authService.register(credentials);
        clearAppDraftData();

        dispatch({
          type: "REGISTER_SUCCESS",
          payload: { user },
        });
      } catch (error: any) {
        const authError = handleAuthError(error);
        const displayMessage =
          authError?.message || "Something went wrong. Please try again.";

        dispatch({
          type: "REGISTER_FAILURE",
          payload: { error: displayMessage },
        });

        throw new Error(displayMessage);
      }
    },
    [clearAppDraftData],
  );

  // Logout method
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      dispatch({ type: "LOGOUT" });
    }
  }, [clearAppDraftData]);

  // Forgot password method
  const forgotPassword = useCallback(async (email: string) => {
    try {
      await authService.forgotPassword(email);
    } catch (error: any) {
      const authError = handleAuthError(error);
      const displayMessage =
        authError?.message || "Something went wrong. Please try again.";
      throw new Error(displayMessage);
    }
  }, []);

  // Reset password method
  const resetPassword = useCallback(
    async (token: string, password: string, confirmPassword: string) => {
      try {
        await authService.resetPassword(token, password, confirmPassword);
      } catch (error: any) {
        const authError = handleAuthError(error);
        const displayMessage =
          authError?.message || "Something went wrong. Please try again.";
        throw new Error(displayMessage);
      }
    },
    [],
  );

  // Verify email method
  const verifyEmail = useCallback(async (token: string) => {
    try {
      await authService.verifyEmail(token);
    } catch (error: any) {
      const authError = handleAuthError(error);
      const displayMessage =
        authError?.message || "Something went wrong. Please try again.";
      throw new Error(displayMessage);
    }
  }, []);

  // Refresh token method
  const refreshToken = useCallback(async () => {
    try {
      await authService.refreshToken();
    } catch (error: any) {
      const authError = handleAuthError(error);
      const displayMessage =
        authError?.message || "Something went wrong. Please try again.";
      dispatch({
        type: "SET_ERROR",
        payload: { error: displayMessage },
      });
      throw new Error(displayMessage);
    }
  }, []);

  const googleLoginVerification = useCallback(async (accessToken: string) => {
    dispatch({ type: "LOGIN_START" });

    try {
      const { user } = await authService.googleVerify(accessToken);
      authService.initializeInterceptors();
      clearAppDraftData();

      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user },
      });
    } catch (error: any) {
      const authError = handleAuthError(error);
      const displayMessage = authError?.message || "Google login failed. Please try again.";

      dispatch({
        type: "LOGIN_FAILURE",
        payload: { error: displayMessage },
      });

      throw new Error(displayMessage);
    }
  }, [clearAppDraftData]);

  const o365LoginVerification = useCallback(async (accessToken: string) => {
    dispatch({ type: "LOGIN_START" });

    try {
      const { user } = await authService.samlVerify(accessToken);
      authService.initializeInterceptors();
      clearAppDraftData();

      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user },
      });
    } catch (error: any) {
      const authError = handleAuthError(error);
      const displayMessage = authError?.message || "Microsoft login failed. Please try again.";

      dispatch({
        type: "LOGIN_FAILURE",
        payload: { error: displayMessage },
      });

      throw new Error(displayMessage);
    }
  }, [clearAppDraftData]);

  // Clear error method
  const clearError = useCallback(() => {
    dispatch({ type: "CLEAR_ERROR" });
  }, []);

  // Initialize on mount
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Memoized context value
  const contextValue = useMemo<AuthContextType>(() => {
    const accessToken = getAccessToken();
    const hasValidSession = !!accessToken && isValidToken(accessToken);
    const authenticated =
      !!state.user && state.isInitialized && hasValidSession;
    const unauthenticated = state.isInitialized && !authenticated;

    return {
      // State
      user: state.user,
      loading: state.loading,
      error: state.error,
      isInitialized: state.isInitialized,
      authenticated,
      unauthenticated,

      // Methods
      login,
      staffLogin,
      register,
      logout,
      forgotPassword,
      resetPassword,
      verifyEmail,
      refreshToken,
      clearError,
      googleLoginVerification,
      o365LoginVerification,
    };
  }, [
    state.user,
    state.loading,
    state.error,
    state.isInitialized,
    login,
    staffLogin,
    register,
    logout,
    forgotPassword,
    resetPassword,
    verifyEmail,
    refreshToken,
    clearError,
    googleLoginVerification,
    o365LoginVerification,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
