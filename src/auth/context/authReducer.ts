import { AuthState, AuthAction, User } from '../types/auth.types';

export const initialAuthState: AuthState = {
  user: null,
  loading: true,
  error: null,
  isInitialized: false,
};

export const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'INITIALIZE_START':
      return {
        ...state,
        loading: true,
        error: null,
      };

    case 'INITIALIZE_SUCCESS':
      return {
        ...state,
        loading: false,
        error: null,
        isInitialized: true,
        user: action.payload.user,
      };

    case 'INITIALIZE_FAILURE':
      return {
        ...state,
        loading: false,
        error: action.payload.error,
        isInitialized: true,
        user: null,
      };

    case 'LOGIN_START':
      return {
        ...state,
        loading: true,
        error: null,
      };

    case 'LOGIN_SUCCESS':
      return {
        ...state,
        loading: false,
        error: null,
        user: action.payload.user,
      };

    case 'LOGIN_FAILURE':
      return {
        ...state,
        loading: false,
        error: action.payload.error,
        user: null,
      };

    case 'REGISTER_START':
      return {
        ...state,
        loading: true,
        error: null,
      };

    case 'REGISTER_SUCCESS':
      return {
        ...state,
        loading: false,
        error: null,
        user: action.payload.user,
      };

    case 'REGISTER_FAILURE':
      return {
        ...state,
        loading: false,
        error: action.payload.error,
        user: null,
      };

    case 'LOGOUT':
      return {
        ...state,
        loading: false,
        error: null,
        user: null,
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        error: null,
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload.error,
      };

    default:
      return state;
  }
};