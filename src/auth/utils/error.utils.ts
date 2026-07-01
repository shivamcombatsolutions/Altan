import { ERROR_MESSAGES } from '../constants/auth.constants';

export interface AuthError {
  message: string;
  code?: string;
  field?: string;
  details?: any;
}

const isAuthError = (error: any): error is AuthError => {
  return !!error && typeof error.message === 'string' && !error.response;
};

const getBackendMessage = (data: any): string | undefined => {
  return data?.message || data?.error?.message;
};

export const handleAuthError = (error: any): AuthError => {
  if (isAuthError(error)) {
    return error;
  }

  if (error instanceof Error && !('response' in error)) {
    return {
      message: error.message || ERROR_MESSAGES.GENERIC_ERROR,
      code: (error as any).code || 'CLIENT_ERROR',
    };
  }

  // Network error
  if (!error.response) {
    return {
      message: ERROR_MESSAGES.NETWORK_ERROR,
      code: 'NETWORK_ERROR',
    };
  }

  const { status, data } = error.response;

  // Handle specific HTTP status codes
  switch (status) {
    case 400:
      return handleBadRequestError(data);
    case 401:
      return handleUnauthorizedError(data);
    case 403:
      return handleForbiddenError(data);
    case 404:
      return handleNotFoundError(data);
    case 422:
      return handleValidationError(data);
    case 429:
      return handleRateLimitError(data);
    case 500:
    case 502:
    case 503:
    case 504:
      return {
        message: ERROR_MESSAGES.SERVER_ERROR,
        code: 'SERVER_ERROR',
        details: data,
      };
    default:
      return {
        message: getBackendMessage(data) || ERROR_MESSAGES.GENERIC_ERROR,
        code: data?.code || 'UNKNOWN_ERROR',
        details: data,
      };
  }
};

const handleBadRequestError = (data: any): AuthError => {
  if (data?.code === 'INVALID_CREDENTIALS') {
    return {
      message: ERROR_MESSAGES.INVALID_CREDENTIALS,
      code: 'INVALID_CREDENTIALS',
    };
  }
  
  if (data?.code === 'EMAIL_ALREADY_EXISTS') {
    return {
      message: ERROR_MESSAGES.EMAIL_ALREADY_EXISTS,
      code: 'EMAIL_ALREADY_EXISTS',
      field: 'email',
    };
  }
  
  if (data?.code === 'WEAK_PASSWORD') {
    return {
      message: ERROR_MESSAGES.WEAK_PASSWORD,
      code: 'WEAK_PASSWORD',
      field: 'password',
    };
  }
  
  return {
    message: getBackendMessage(data) || ERROR_MESSAGES.VALIDATION_ERROR,
    code: data?.code || 'BAD_REQUEST',
    field: data?.field,
  };
};

const handleUnauthorizedError = (data: any): AuthError => {
  if (data?.code === 'TOKEN_EXPIRED') {
    return {
      message: ERROR_MESSAGES.TOKEN_EXPIRED,
      code: 'TOKEN_EXPIRED',
    };
  }
  
  if (data?.code === 'EMAIL_NOT_VERIFIED') {
    return {
      message: ERROR_MESSAGES.EMAIL_NOT_VERIFIED,
      code: 'EMAIL_NOT_VERIFIED',
    };
  }
  
  return {
    message: ERROR_MESSAGES.INVALID_CREDENTIALS,
    code: 'UNAUTHORIZED',
  };
};

const handleForbiddenError = (data: any): AuthError => {
  if (data?.code === 'ACCOUNT_LOCKED') {
    return {
      message: ERROR_MESSAGES.ACCOUNT_LOCKED,
      code: 'ACCOUNT_LOCKED',
    };
  }
  
  return {
    message: ERROR_MESSAGES.UNAUTHORIZED,
    code: 'FORBIDDEN',
  };
};

const handleNotFoundError = (data: any): AuthError => {
  return {
    message: ERROR_MESSAGES.USER_NOT_FOUND,
    code: 'USER_NOT_FOUND',
  };
};

const handleValidationError = (data: any): AuthError => {
  // Handle validation errors with field-specific messages
  if (data?.errors && Array.isArray(data.errors)) {
    const firstError = data.errors[0];
    return {
      message: firstError.message || ERROR_MESSAGES.VALIDATION_ERROR,
      code: 'VALIDATION_ERROR',
      field: firstError.field,
      details: data.errors,
    };
  }
  
  return {
    message: getBackendMessage(data) || ERROR_MESSAGES.VALIDATION_ERROR,
    code: 'VALIDATION_ERROR',
    field: data?.field,
  };
};

const handleRateLimitError = (data: any): AuthError => {
  const retryAfter = data?.retryAfter || 60;
  return {
    message: `Too many requests. Please try again in ${retryAfter} seconds.`,
    code: 'RATE_LIMIT_EXCEEDED',
    details: { retryAfter },
  };
};

// Error logging utility
export const logAuthError = (error: AuthError, context?: string): void => {
  const logData = {
    message: error.message,
    code: error.code,
    field: error.field,
    context,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: window.location.href,
  };
  
  // In production, send to logging service
  if (process.env.NODE_ENV === 'production') {
    // Send to logging service (e.g., Sentry, LogRocket, etc.)
    console.error('Auth Error:', logData);
  } else {
    console.error('Auth Error:', logData);
  }
};

// User-friendly error messages for display
export const getDisplayErrorMessage = (error: AuthError): string => {
  // Return user-friendly messages while keeping technical details in logs
  switch (error.code) {
    case 'NETWORK_ERROR':
      return 'Unable to connect. Please check your internet connection.';
    case 'INVALID_CREDENTIALS':
      return 'Invalid email or password.';
    case 'EMAIL_ALREADY_EXISTS':
      return 'An account with this email already exists.';
    case 'USER_NOT_FOUND':
      return 'No account found with this email.';
    case 'EMAIL_NOT_VERIFIED':
      return 'Please verify your email before signing in.';
    case 'ACCOUNT_LOCKED':
      return 'Account temporarily locked. Please try again later.';
    case 'WEAK_PASSWORD':
      return 'Password is too weak. Please choose a stronger password.';
    case 'TOKEN_EXPIRED':
      return 'Session expired. Please sign in again.';
    case 'RATE_LIMIT_EXCEEDED':
      return error.message; // Already user-friendly
    case 'SERVER_ERROR':
      return 'Server is temporarily unavailable. Please try again later.';
    default:
      return error.message || 'Something went wrong. Please try again.';
  }
};
