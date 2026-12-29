import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiHandler } from './api.js';
import { BASE_SECURITY_HEADERS, HTML_SECURITY_HEADERS } from './headers.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

async function loadDotEnv() {
  try {
    const raw = await fsp.readFile(path.join(rootDir, '.env'), 'utf8');
    for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const index = trimmed.indexOf('=');
      if (index <= 0) continue;
      const key = trimmed.slice(0, index).trim();
      let value = trimmed.slice(index + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch (error) {
    if (error?.code !== 'ENOENT') console.warn('[genisys-admin] Could not read .env:', error.message);
  }
}

function resolveSafePath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const relative = decoded.replace(/^\/+/, '');
  const resolved = path.resolve(distDir, relative);
  if (resolved !== distDir && !resolved.startsWith(`${distDir}${path.sep}`)) return null;
  return resolved;
}

function sendText(res, status, message) {
  res.writeHead(status, {
    ...BASE_SECURITY_HEADERS,
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(message);
}

async function serveStatic(req, res) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed');
    return;
  }

  const url = new URL(req.url || '/', 'http://localhost');
  const requested = resolveSafePath(url.pathname);
  if (!requested) {
    sendText(res, 400, 'Bad Request');
    return;
  }

  let filePath = requested;
  let stat = null;
  try {
    stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = await fsp.stat(filePath);
    }
  } catch {
    stat = null;
  }

  if (!stat || !stat.isFile()) {
    const acceptsHtml = String(req.headers.accept || '').includes('text/html');
    const hasFileExtension = path.extname(url.pathname) !== '';
    if (acceptsHtml && !hasFileExtension) {
      filePath = path.join(distDir, 'index.html');
      try {
        stat = await fsp.stat(filePath);
      } catch {
        sendText(res, 404, 'Not Found');
        return;
      }
    } else {
      sendText(res, 404, 'Not Found');
      return;
    }
  }

  const extension = path.extname(filePath).toLowerCase();
  const contentType = STATIC_MIME[extension] || 'application/octet-stream';
  const isHashedAsset = filePath.startsWith(path.join(distDir, 'assets') + path.sep);
  const isHtml = extension === '.html';
  res.writeHead(200, {
    ...(isHtml ? HTML_SECURITY_HEADERS : BASE_SECURITY_HEADERS),
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': isHashedAsset
      ? 'public, max-age=31536000, immutable'
      : isHtml
        ? 'no-cache'
        : 'public, max-age=3600',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).on('error', () => res.destroy()).pipe(res);
}

async function main() {
  await loadDotEnv();

  try {
    await fsp.access(path.join(distDir, 'index.html'));
  } catch {
    console.error('Missing dist/index.html. Run "npm run build" before "npm start".');
    process.exit(1);
  }

  const api = createApiHandler({
    rootDir,
    enforceProduction: process.env.NODE_ENV === 'production',
  });
  const server = http.createServer((req, res) => {
    api(req, res, () => {
      serveStatic(req, res).catch((error) => {
        console.error('Static server error:', error);
        if (!res.headersSent) sendText(res, 500, 'Internal Server Error');
        else res.destroy();
      });
    });
  });

  const port = Number(process.env.PORT) || 4173;
  const host = process.env.HOST || '0.0.0.0';
  server.listen(port, host, () => {
    console.log(`Genisys site + admin running at http://localhost:${port}`);
    console.log(`Admin panel: http://localhost:${port}/admin`);
    if (!process.env.ADMIN_PASSWORD) {
      console.warn('Using default admin credentials. Set ADMIN_USERNAME and ADMIN_PASSWORD in .env for deployment.');
    }
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
