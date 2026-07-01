import axios from 'axios';
import {
  LoginCredentials,
  RegisterCredentials,
  AuthResponse,
  User
} from '../types/auth.types';
import { AUTH_ENDPOINTS } from '../constants/auth.constants';
import { handleAuthError, logAuthError } from '../utils/error.utils';
import {
  setSession,
  clearSession,
  getAccessToken,
  getRefreshToken
} from '../utils/security.utils';

class AuthService {
  private baseURL: string;

  constructor() {
    this.baseURL = import.meta.env.VITE_HOST_API;
  }

  // Initialize axios interceptors
  initializeInterceptors() {
    // Request interceptor to add auth token
    axios.interceptors.request.use(
      (config) => {
        const token = getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            await this.refreshToken();
            const newToken = getAccessToken();
            if (newToken) {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return axios(originalRequest);
            }
          } catch (refreshError) {
            this.logout();
            window.location.href = '/auth/customer/login';
          }
        }

        return Promise.reject(error);
      }
    );
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return this.authenticate(credentials, AUTH_ENDPOINTS.LOGIN, 'customer');
  }

  async staffLogin(credentials: LoginCredentials): Promise<AuthResponse> {
    return this.authenticate(credentials, AUTH_ENDPOINTS.STAFF_LOGIN, 'staff');
  }

  private normalizeRole(rawUser: any, defaultRole: User['role']): User['role'] {
    const type = String(rawUser?.type || '').toUpperCase();
    const roles = (rawUser?.roles || rawUser?.permissions || []).map((role: string) => String(role).toUpperCase());
    const rawRole = String(rawUser?.role || '').toLowerCase();

    if (rawRole === 'super_admin' || roles.includes('SUPER_ADMIN')) {
      return 'super_admin';
    }

    if (rawRole === 'admin' || roles.includes('ADMIN')) {
      return 'admin';
    }

    if (rawRole === 'staff' || type === 'STAFF' || type === 'INTERNAL' || roles.includes('STAFF') || roles.includes('INTERNAL')) {
      return 'staff';
    }

    if (rawRole === 'customer' || type === 'CUSTOMER' || roles.includes('CUSTOMER')) {
      return 'customer';
    }

    return defaultRole;
  }

  private normalizeUser(rawData: any, fallbackEmail: string, defaultRole: User['role']): User {
    const rawUser = rawData?.user || rawData;
    const profile = rawUser?.profile || {};
    const firstName = profile.first_name || '';
    const lastName = profile.last_name || '';
    const derivedName = [firstName, lastName].filter(Boolean).join(' ').trim();

    return {
      id: rawUser?.id || rawData?.id || rawUser?.sub || rawData?.sub || 'user-' + Date.now(),
      email: rawUser?.email || rawData?.email || fallbackEmail,
      full_name: rawUser?.full_name || rawUser?.name || rawData?.full_name || rawData?.name || derivedName || 'User',
      company_name: profile.company_name || rawUser?.company_name || rawData?.company_name || rawUser?.company || rawData?.company || '',
      company_email: profile.company_email || rawUser?.company_email || rawData?.company_email || '',
      company_phone: profile.company_phone || rawUser?.company_phone || rawData?.company_phone || '',
      company_address: profile.company_address || rawUser?.company_address || rawData?.company_address || '',
      personal_phone: profile.personal_phone || rawUser?.personal_phone || rawData?.personal_phone || '',
      permissions: rawUser?.permissions || rawData?.permissions || rawUser?.roles || rawData?.roles || ['user'],
      role: this.normalizeRole(rawUser, defaultRole),
      isEmailVerified: rawUser?.isEmailVerified || rawData?.isEmailVerified || rawUser?.email_verified || rawData?.email_verified || true,
      createdAt: rawUser?.createdAt || rawData?.createdAt || rawUser?.created_at || rawData?.created_at || new Date().toISOString(),
      updatedAt: rawUser?.updatedAt || rawData?.updatedAt || rawUser?.updated_at || rawData?.updated_at || new Date().toISOString(),
    };
  }

  private async authenticate(
    credentials: LoginCredentials,
    endpoint: string,
    defaultRole: User['role']
  ): Promise<AuthResponse> {
    try {
      const response = await axios.post(`${this.baseURL}${endpoint}`, {
        email: credentials.email.toLowerCase().trim(),
        password: credentials.password,
      });

      const responseData = response.data;

      // Handle different response structures from third-party API
      let accessToken: string;
      let refreshToken: string = '';
      accessToken = responseData.token || responseData.accessToken || responseData.access_token;
      refreshToken = responseData.refreshToken || responseData.refresh_token || '';
      const user = this.normalizeUser(responseData, credentials.email, defaultRole);

      // Validate user permissions (basic validation)
      if (!user.permissions || user.permissions.length === 0) {
        user.permissions = ['user']; // Default permission
      }

      // Set session (without remember me functionality)
      setSession(accessToken, refreshToken);

      // Store user data in localStorage for session persistence
      // (since third-party API may not have /api/me endpoint)
      localStorage.setItem('atlan_user', JSON.stringify(user));

      return { user, accessToken, refreshToken };
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, endpoint === AUTH_ENDPOINTS.STAFF_LOGIN ? 'staffLogin' : 'login');
      throw authError;
    }
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const response = await axios.post(`${this.baseURL}${AUTH_ENDPOINTS.REGISTER}`, {
        full_name: credentials.full_name.trim(),
        email: credentials.email.toLowerCase().trim(),
        password: credentials.password,
        confirm_password: credentials.confirm_password,
        company_name: credentials.company_name.trim(),
        company_email: credentials.company_email.toLowerCase().trim(),
        company_phone: credentials.company_phone.trim(),
        company_address: credentials.company_address.trim(),
        personal_phone: credentials.personal_phone.trim(),
        terms_accepted: credentials.terms_accepted,
      });

      const responseData = response.data;

      // Handle different response structures from third-party API
      let user: User;
      let accessToken: string;
      let refreshToken: string = '';

      if (responseData.token) {
        // If API returns token directly
        accessToken = responseData.token;
        user = {
          id: responseData.user?.id || responseData.id || 'user-' + Date.now(),
          email: responseData.user?.email || responseData.email || credentials.email,
          full_name: responseData.user?.full_name || responseData.full_name || credentials.full_name,
          company_name: responseData.user?.company_name || responseData.company_name || credentials.company_name,
          company_email: responseData.user?.company_email || responseData.company_email || credentials.company_email,
          company_phone: responseData.user?.company_phone || responseData.company_phone || credentials.company_phone,
          company_address: responseData.user?.company_address || responseData.company_address || credentials.company_address,
          personal_phone: responseData.user?.personal_phone || responseData.personal_phone || credentials.personal_phone,
          permissions: responseData.user?.permissions || responseData.permissions || ['user'],
          role: responseData.user?.role || responseData.role || 'customer',
          isEmailVerified: responseData.user?.isEmailVerified || responseData.isEmailVerified || false,
          createdAt: responseData.user?.createdAt || responseData.createdAt || new Date().toISOString(),
          updatedAt: responseData.user?.updatedAt || responseData.updatedAt || new Date().toISOString(),
        };
      } else {
        // If API returns user and accessToken separately
        accessToken = responseData.accessToken || responseData.access_token;
        refreshToken = responseData.refreshToken || responseData.refresh_token || '';
        user = {
          id: responseData.user?.id || 'user-' + Date.now(),
          email: responseData.user?.email || credentials.email,
          full_name: responseData.user?.full_name || credentials.full_name,
          company_name: responseData.user?.company_name || credentials.company_name,
          company_email: responseData.user?.company_email || credentials.company_email,
          company_phone: responseData.user?.company_phone || credentials.company_phone,
          company_address: responseData.user?.company_address || credentials.company_address,
          personal_phone: responseData.user?.personal_phone || credentials.personal_phone,
          permissions: responseData.user?.permissions || ['user'],
          role: responseData.user?.role || 'customer',
          isEmailVerified: responseData.user?.isEmailVerified || false,
          createdAt: responseData.user?.createdAt || new Date().toISOString(),
          updatedAt: responseData.user?.updatedAt || new Date().toISOString(),
        };
      }

      // Set session
      setSession(accessToken, refreshToken);

      // Store user data in localStorage for session persistence
      localStorage.setItem('atlan_user', JSON.stringify(user));

      return { user, accessToken, refreshToken };
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'register');
      throw authError;
    }
  }

  async logout(): Promise<void> {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await axios.post(`${this.baseURL}${AUTH_ENDPOINTS.LOGOUT}`, {
          refreshToken,
        });
      }
    } catch (error) {
      // Log error but don't throw - we still want to clear local session
      console.error('Logout error:', error);
    } finally {
      clearSession();
      // Also clear stored user data
      localStorage.removeItem('atlan_user');
    }
  }

  async refreshToken(): Promise<string> {
    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await axios.post(`${this.baseURL}${AUTH_ENDPOINTS.REFRESH}`, {
        refreshToken,
      });

      const { accessToken, refreshToken: newRefreshToken } = response.data;
      setSession(accessToken, newRefreshToken);

      return accessToken;
    } catch (error: any) {
      clearSession();
      const authError = handleAuthError(error);
      logAuthError(authError, 'refreshToken');
      throw authError;
    }
  }

  async getCurrentUser(): Promise<User> {
    try {
      const response = await axios.get(`${this.baseURL}${AUTH_ENDPOINTS.ME}`);
      const userData = response.data;

      return this.normalizeUser(userData, userData?.user?.email || userData?.email || '', 'customer');
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'getCurrentUser');
      throw authError;
    }
  }

  async forgotPassword(email: string): Promise<void> {
    try {
      await axios.post(`${this.baseURL}${AUTH_ENDPOINTS.FORGOT_PASSWORD}`, {
        email: email.toLowerCase().trim(),
      });
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'forgotPassword');
      throw authError;
    }
  }

  async resetPassword(token: string, password: string, confirmPassword: string): Promise<void> {
    try {
      await axios.post(
        `${this.baseURL}${AUTH_ENDPOINTS.RESET_PASSWORD}`,
        {
          new_password: password,
          confirm_password: confirmPassword,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'resetPassword');
      throw authError;
    }
  }

  async verifyEmail(token: string): Promise<void> {
    try {
      await axios.post(`${this.baseURL}${AUTH_ENDPOINTS.VERIFY_EMAIL}`, {
        token,
      });
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'verifyEmail');
      throw authError;
    }
  }

  async googleVerify(accessToken: string): Promise<{ user: User; accessToken: string }> {
    try {
      const response = await axios.get(`${this.baseURL}${AUTH_ENDPOINTS.ME}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const user = this.normalizeUser(response.data, response.data?.email || '', 'customer');

      setSession(accessToken);
      localStorage.setItem('atlan_user', JSON.stringify(user));

      return { user, accessToken };
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'googleVerify');
      throw authError;
    }
  }

  async samlVerify(accessToken: string): Promise<{ user: User; accessToken: string }> {
    try {
      const response = await axios.get(`${this.baseURL}${AUTH_ENDPOINTS.ME}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const user = this.normalizeUser(response.data, response.data?.email || '', 'staff');

      setSession(accessToken);
      localStorage.setItem('atlan_user', JSON.stringify(user));

      return { user, accessToken };
    } catch (error: any) {
      const authError = handleAuthError(error);
      logAuthError(authError, 'samlVerify');
      throw authError;
    }
  }
}

export const authService = new AuthService();
