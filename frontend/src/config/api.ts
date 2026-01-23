// API Configuration for production deployment
// In development: uses Vite proxy (relative URLs work)
// In production: uses VITE_API_URL environment variable

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

export const getApiUrl = (path: string): string => {
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
};

export const getSocketUrl = (): string => {
  // In production, use the API URL for socket connection
  // In development, socket connects to localhost:3001
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // Development fallback
  if (import.meta.env.DEV) {
    return 'http://localhost:3001';
  }

  // Fallback to same origin (won't work for cross-origin deployment)
  return window.location.origin;
};
