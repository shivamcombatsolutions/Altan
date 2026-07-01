export function getApiErrorMessage(error: any, fallback = 'Something went wrong'): string {
  const candidate =
    error?.error?.message ||
    error?.details?.message ||
    error?.details ||
    error?.error ||
    error?.message ||
    error?.msg;

  if (typeof candidate === 'string' && candidate.trim()) {
    return candidate;
  }

  return fallback;
}
