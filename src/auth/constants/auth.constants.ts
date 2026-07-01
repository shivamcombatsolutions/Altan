// Storage keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER_PERMISSIONS: 'userPermissions',
  // REMEMBER_ME: 'rememberMe', // Commented out as per third-party API limitation
} as const;

// Auth endpoints
export const AUTH_ENDPOINTS = {
  LOGIN: '/login',
  STAFF_LOGIN: '/login/staff',
  REGISTER: '/signup',
  LOGOUT: '/logout',
  REFRESH: '/refresh',
  ME: '/me',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_EMAIL: '/verify-email',
  GOOGLE_VERIFY: '/google/verify',
  SAML_LOGIN: '/saml/login',
} as const;

// User roles and permissions
export const USER_ROLES = {
  CUSTOMER: 'customer',
  STAFF: 'staff',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const;

export const PERMISSIONS = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  COMPANY: 'company',
  USER: 'user',
} as const;

// Validation constants
export const VALIDATION_RULES = {
  EMAIL: {
    REQUIRED: 'Email is required',
    INVALID: 'Please enter a valid email address',
  },
  PASSWORD: {
    REQUIRED: 'Password is required',
    MIN_LENGTH: 'Password must be at least 8 characters',
    PATTERN: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  },
  FULL_NAME: {
    REQUIRED: 'Full name is required',
    MIN_LENGTH: 'Full name must be at least 2 characters',
  },
  COMPANY_NAME: {
    REQUIRED: 'Company name is required',
    MIN_LENGTH: 'Company name must be at least 2 characters',
  },
  COMPANY_EMAIL: {
    REQUIRED: 'Company email is required',
    INVALID: 'Please enter a valid company email address',
  },
  COMPANY_PHONE: {
    REQUIRED: 'Company phone is required',
    INVALID: 'Please enter a valid company phone number',
  },
  COMPANY_ADDRESS: {
    REQUIRED: 'Company address is required',
    MIN_LENGTH: 'Company address must be at least 5 characters',
  },
  PERSONAL_PHONE: {
    REQUIRED: 'Personal phone is required',
    INVALID: 'Please enter a valid personal phone number',
  },
  CONFIRM_PASSWORD: {
    REQUIRED: 'Please confirm your password',
    MATCH: 'Passwords do not match',
  },
  TERMS: {
    REQUIRED: 'You must accept the terms and conditions',
  },
} as const;

// Security constants
export const SECURITY = {
  TOKEN_REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
} as const;

// Error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
  USER_NOT_FOUND: 'No account found with this email address.',
  EMAIL_ALREADY_EXISTS: 'An account with this email already exists.',
  WEAK_PASSWORD: 'Password is too weak. Please choose a stronger password.',
  TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
  UNAUTHORIZED: 'You are not authorized to access this resource.',
  SERVER_ERROR: 'Server error. Please try again later.',
  VALIDATION_ERROR: 'User already exists.',
  EMAIL_NOT_VERIFIED: 'Please verify your email address before logging in.',
  ACCOUNT_LOCKED: 'Account temporarily locked due to multiple failed login attempts.',
  GENERIC_ERROR: 'Something went wrong. Please try again.',
} as const;
