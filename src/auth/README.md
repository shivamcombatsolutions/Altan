# Authentication Module

A comprehensive, secure authentication system built with React, TypeScript, Material-UI, and JWT tokens.

## Features

### 🔐 Security
- JWT token-based authentication with refresh tokens
- Password strength validation with real-time feedback
- Rate limiting for login attempts with account lockout
- CSRF protection and input sanitization
- Secure session management (localStorage vs sessionStorage)
- Permission-based access control
- Email verification workflow

### 🎨 UI/UX
- Modern Material-UI components with custom styling
- Responsive design for all screen sizes
- Loading states and error handling
- Password visibility toggle with tooltips
- Social login buttons (Google, Microsoft)
- Animated alerts and feedback messages
- Accessibility compliant components

### 🛡️ Error Handling
- Comprehensive error mapping and user-friendly messages
- Network error detection and retry mechanisms
- Validation errors with field-specific feedback
- Centralized error logging and monitoring
- Graceful fallbacks for failed operations

### 🔄 State Management
- React Context API with useReducer for predictable state updates
- Automatic token refresh with axios interceptors
- Persistent authentication state across browser sessions
- Loading and initialization states

## Architecture

```
src/auth/
├── constants/          # Authentication constants and configuration
├── context/           # React Context and Provider
├── guards/            # Route protection components
├── hooks/             # Custom authentication hooks
├── services/          # API service layer
├── types/             # TypeScript type definitions
└── utils/             # Utility functions and helpers
```

## Quick Start

### 1. Setup Environment Variables

```env
REACT_APP_API_URL=http://localhost:3001/api
```

### 2. Wrap Your App

```tsx
import { AuthProvider } from './auth/context/authProvider';

function App() {
  return (
    <AuthProvider>
      {/* Your app components */}
    </AuthProvider>
  );
}
```

### 3. Protect Routes

```tsx
import AuthGuard from './auth/guards/authGuard';

function ProtectedPage() {
  return (
    <AuthGuard requiredPermissions={['admin']}>
      <YourComponent />
    </AuthGuard>
  );
}
```

### 4. Use Authentication

```tsx
import { useAuthContext } from './auth/hooks/useAuthContext';

function LoginForm() {
  const { login, loading, error } = useAuthContext();
  
  const handleLogin = async (credentials) => {
    try {
      await login(credentials);
      // Redirect to dashboard
    } catch (error) {
      // Error is automatically handled
    }
  };
}
```

## Components

### Authentication Views
- **CustomerLoginView**: Customer login with email/password and social options
- **CustomerRegisterView**: Customer registration with validation
- **StaffLoginView**: Staff portal with enhanced security messaging
- **ForgotPasswordView**: Password reset request
- **ResetPasswordView**: Password reset with token validation

### UI Components
- **AuthCard**: Styled card container for auth forms
- **AuthAlert**: Dismissible alert for errors and messages
- **PasswordStrengthIndicator**: Real-time password strength feedback
- **SocialLoginButton**: Configurable social login buttons

### Guards
- **AuthGuard**: Protects routes requiring authentication
- **GuestGuard**: Redirects authenticated users away from auth pages
- **RoleGuard**: Permission-based component access control

## API Integration

### Endpoints
```typescript
const AUTH_ENDPOINTS = {
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  LOGOUT: '/auth/logout',
  REFRESH: '/auth/refresh',
  ME: '/auth/me',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  VERIFY_EMAIL: '/auth/verify-email',
};
```

### Request/Response Format

#### Login Request
```json
{
  "email": "user@example.com",
  "password": "securePassword123!",
  "rememberMe": true
}
```

#### Auth Response
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "fullName": "John Doe",
    "permissions": ["user", "company"],
    "role": "customer",
    "isEmailVerified": true
  },
  "accessToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token"
}
```

## Security Features

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Rate Limiting
- Maximum 5 failed login attempts
- 15-minute lockout period
- Automatic reset on successful login

### Token Management
- Access tokens with short expiration (15 minutes)
- Refresh tokens with longer expiration (7 days)
- Automatic token refresh before expiration
- Secure storage based on "Remember Me" preference

### Permission System
```typescript
const USER_ROLES = {
  CUSTOMER: 'customer',
  STAFF: 'staff',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
};

const PERMISSIONS = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  COMPANY: 'company',
  USER: 'user',
};
```

## Validation

### Email Validation
- RFC compliant email format
- Domain validation
- Trimming and lowercase conversion

### Password Validation
- Real-time strength checking
- Pattern matching for complexity
- Confirmation matching

### Form Validation
- Yup schema validation
- React Hook Form integration
- Field-level error display
- Async validation support

## Error Handling

### Error Types
```typescript
interface AuthError {
  message: string;
  code?: string;
  field?: string;
  details?: any;
}
```

### Common Error Codes
- `INVALID_CREDENTIALS`: Wrong email/password
- `EMAIL_ALREADY_EXISTS`: Registration with existing email
- `TOKEN_EXPIRED`: Session expired
- `ACCOUNT_LOCKED`: Too many failed attempts
- `EMAIL_NOT_VERIFIED`: Unverified email address
- `NETWORK_ERROR`: Connection issues

## Customization

### Styling
The authentication components use Material-UI's theming system. Customize by updating your theme:

```tsx
const theme = createTheme({
  palette: {
    primary: {
      main: '#your-primary-color',
    },
  },
});
```

### Validation Rules
Update validation constants in `src/auth/constants/auth.constants.ts`:

```typescript
export const SECURITY = {
  PASSWORD_MIN_LENGTH: 12, // Increase minimum length
  MAX_LOGIN_ATTEMPTS: 3,   // Reduce max attempts
  // ... other settings
};
```

### Error Messages
Customize error messages in `src/auth/constants/auth.constants.ts`:

```typescript
export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Your custom message',
  // ... other messages
};
```

## Testing

### Unit Tests
```bash
npm test src/auth
```

### Integration Tests
```bash
npm run test:integration
```

### E2E Tests
```bash
npm run test:e2e
```

## Performance

### Optimizations
- Lazy loading of auth components
- Memoized context values
- Debounced validation
- Efficient re-renders with React.memo

### Bundle Size
- Tree-shakable utilities
- Minimal dependencies
- Code splitting by route

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Contributing

1. Follow TypeScript strict mode
2. Add tests for new features
3. Update documentation
4. Follow Material-UI design patterns
5. Ensure accessibility compliance

## License

MIT License - see LICENSE file for details.