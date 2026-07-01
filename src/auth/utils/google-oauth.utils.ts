const GOOGLE_OAUTH_ORIGIN_KEY = 'google_oauth_origin';

export const setGoogleOAuthOrigin = (path: string): void => {
  localStorage.setItem(GOOGLE_OAUTH_ORIGIN_KEY, path);
};

export const getAndClearGoogleOAuthOrigin = (): string => {
  const path = localStorage.getItem(GOOGLE_OAUTH_ORIGIN_KEY) ?? '/auth/customer/login';
  localStorage.removeItem(GOOGLE_OAUTH_ORIGIN_KEY);
  return path;
};
