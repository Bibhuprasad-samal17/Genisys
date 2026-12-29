import { defineConfig, loadEnv } from 'vite';
import { createApiHandler } from './server/api.js';
import { BASE_SECURITY_HEADERS, HTML_SECURITY_HEADERS } from './server/headers.js';

function adminApiPlugin(env) {
  let api = null;
  const getApi = () => {
    if (!api) {
      api = createApiHandler({
        rootDir: process.cwd(),
        username: env.ADMIN_USERNAME || undefined,
        password: env.ADMIN_PASSWORD || undefined,
        dataDir: env.GENISYS_DATA_DIR || undefined,
      });
    }
    return api;
  };

  return {
    name: 'genisys-admin-api',
    configureServer(server) {
      server.middlewares.use(getApi());
    },
    configurePreviewServer(server) {
      server.middlewares.use(getApi());
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    base: '/',
    server: { host: '127.0.0.1', port: 5173, strictPort: false, headers: BASE_SECURITY_HEADERS },
    preview: { host: '127.0.0.1', port: 4173, strictPort: false, headers: HTML_SECURITY_HEADERS },
    plugins: [adminApiPlugin(env)],
    esbuild: {
      jsx: 'automatic',
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
    },
  };
});
