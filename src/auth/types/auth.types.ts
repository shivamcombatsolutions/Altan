export interface User {
  id: string;
  email: string;
  full_name: string;
  company_name?: string;
  company_email?: string;
  company_phone?: string;
  company_address?: string;
  personal_phone?: string;
  permissions: string[];
  role: "customer" | "staff" | "admin" | "super_admin";
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}
export type EditCustomerFormValuesSchema = {
  fullName: string;
  email: string;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  personalPhone: string;
};
export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  // rememberMe: boolean; // Commented out - not supported by third-party API
}

export interface RegisterCredentials {
  full_name: string;
  email: string;
  password: string;
  confirm_password: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  company_address: string;
  personal_phone: string;
  terms_accepted: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface AuthContextType {
  // State
  user: User | null;
  loading: boolean;
  error: string | null;
  isInitialized: boolean;
  authenticated: boolean;
  unauthenticated: boolean;

  // Methods
  login: (credentials: LoginCredentials) => Promise<void>;
  staffLogin: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  googleLoginVerification: (token: string) => Promise<void>;
  o365LoginVerification: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (
    token: string,
    password: string,
    confirmPassword: string,
  ) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
  refreshToken: () => Promise<void>;
  clearError: () => void;
}

export type AuthAction =
  | { type: "INITIALIZE_START" }
  | { type: "INITIALIZE_SUCCESS"; payload: { user: User | null } }
  | { type: "INITIALIZE_FAILURE"; payload: { error: string } }
  | { type: "LOGIN_START" }
  | { type: "LOGIN_SUCCESS"; payload: { user: User } }
  | { type: "LOGIN_FAILURE"; payload: { error: string } }
  | { type: "REGISTER_START" }
  | { type: "REGISTER_SUCCESS"; payload: { user: User } }
  | { type: "REGISTER_FAILURE"; payload: { error: string } }
  | { type: "LOGOUT" }
  | { type: "CLEAR_ERROR" }
  | { type: "SET_ERROR"; payload: { error: string } };
