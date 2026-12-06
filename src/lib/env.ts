export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'CargoFlow AI',
  appEnv: import.meta.env.VITE_APP_ENV || 'development',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  useMockData: (import.meta.env.VITE_USE_MOCK_DATA ?? 'true') !== 'false',
} as const;
