import axios from 'axios';
import { STORAGE_KEYS, SECURITY } from '../constants/auth.constants';

// JWT token utilities
export const jwtDecode = (token: string): any => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Error decoding JWT token:', error);
    return null;
  }
};

export const isValidToken = (accessToken: string): boolean => {
  if (!accessToken) return false;
  
  try {
    const decoded = jwtDecode(accessToken);
    if (!decoded || !decoded.exp) return false;
    
    const currentTime = Date.now() / 1000;
    return decoded.exp > currentTime;
  } catch (error) {
    console.error('Error validating token:', error);
    return false;
  }
};

export const isTokenExpiringSoon = (accessToken: string): boolean => {
  if (!accessToken) return true;
  
  try {
    const decoded = jwtDecode(accessToken);
    if (!decoded || !decoded.exp) return true;
    
    const currentTime = Date.now();
    const expiryTime = decoded.exp * 1000;
    const timeUntilExpiry = expiryTime - currentTime;
    
    return timeUntilExpiry <= SECURITY.TOKEN_REFRESH_THRESHOLD;
  } catch (error) {
    console.error('Error checking token expiry:', error);
    return true;
  }
};

// Session management
export const setSession = (accessToken: string | null, refreshToken?: string | null): void => {
  try {
    if (accessToken) {
      // Always use sessionStorage since remember me is not supported
      sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
      
      if (refreshToken) {
        sessionStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
      }
      
      // Set axios default authorization header
      axios.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
    } else {
      clearSession();
    }
  } catch (error) {
    console.error('Error setting session:', error);
  }
};

export const clearSession = (): void => {
  try {
    // Clear from both storages to be safe
    sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.USER_PERMISSIONS);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_PERMISSIONS);
    
    // Clear axios authorization header
    delete axios.defaults.headers.common.Authorization;
  } catch (error) {
    console.error('Error clearing session:', error);
  }
};

export const getAccessToken = (): string | null => {
  try {
    // Check sessionStorage first, then localStorage for backward compatibility
    return sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || 
           localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  } catch (error) {
    console.error('Error getting access token:', error);
    return null;
  }
};

export const getRefreshToken = (): string | null => {
  try {
    // Check sessionStorage first, then localStorage for backward compatibility
    return sessionStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) || 
           localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  } catch (error) {
    console.error('Error getting refresh token:', error);
    return null;
  }
};

// Storage type management (commented out - remember me not supported by third-party API)
// const getStorageType = (): Storage => {
//   const rememberMe = localStorage.getItem(STORAGE_KEYS.REMEMBER_ME) === 'true';
//   return rememberMe ? localStorage : sessionStorage;
// };

// export const setRememberMe = (remember: boolean): void => {
//   // Remember me functionality commented out - not supported by third-party API
//   console.log('Remember me functionality is not supported by the third-party API');
// };

// Security utilities
export const sanitizeInput = (input: string): string => {
  return input.trim().replace(/[<>]/g, '');
};

export const generateCSRFToken = (): string => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

export const checkLoginAttempts = (): { allowed: boolean; remainingTime?: number } => {
  return { allowed: true };
};

export const recordLoginAttempt = (success: boolean): void => {
  void success;
};

// Permission utilities
export const hasPermission = (userPermissions: string[], requiredPermission: string): boolean => {
  return userPermissions.includes(requiredPermission) || 
         userPermissions.includes('super_admin');
};

export const hasAnyPermission = (userPermissions: string[], requiredPermissions: string[]): boolean => {
  return requiredPermissions.some(permission => hasPermission(userPermissions, permission));
};
