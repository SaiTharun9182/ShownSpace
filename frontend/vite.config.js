import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend proxy targets are configurable per environment. The default local
// topology is one backend on port 8080 with namespaced Events and Sports APIs.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const mainApi = env.VITE_MAIN_API_URL || 'http://localhost:8080';
  const eventsApi = env.VITE_EVENTS_BACKEND_URL || mainApi;
  const sportsApi = env.VITE_SPORTS_BACKEND_URL || mainApi;

  const proxy = {
    '/api': { target: mainApi, changeOrigin: true, secure: false },
    '/events-api': {
      target: eventsApi,
      changeOrigin: true,
      secure: false,
    },
    '/sports-api': {
      target: sportsApi,
      changeOrigin: true,
      secure: false,
    },
  };

  return {
    plugins: [react()],
    server: { port: Number(env.VITE_PORT || 5173), host: true, proxy },
    preview: { port: Number(env.VITE_PORT || 5173), proxy },
  };
});
