const SAML_OAUTH_ORIGIN_KEY = 'saml_oauth_origin';

export const setSamlOAuthOrigin = (path: string): void => {
  localStorage.setItem(SAML_OAUTH_ORIGIN_KEY, path);
};

export const getAndClearSamlOAuthOrigin = (): string => {
  const path = localStorage.getItem(SAML_OAUTH_ORIGIN_KEY) ?? '/auth/staff/login';
  localStorage.removeItem(SAML_OAUTH_ORIGIN_KEY);
  return path;
};
