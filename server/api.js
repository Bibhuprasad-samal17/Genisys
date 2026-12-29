import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createContentStore, ValidationError } from './contentStore.js';
import { BASE_SECURITY_HEADERS } from './headers.js';

const COOKIE_NAME = 'genisys_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const MAX_JSON_BYTES = 1024 * 1024;
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = 'Genisys@2026';
const SESSION_SWEEP_INTERVAL_MS = 60 * 1000;

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.headers = headers;
  }
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...BASE_SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

function parseCookies(header) {
  const cookies = Object.create(null);
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let done = false;

    const fail = (error) => {
      if (done) return;
      done = true;
      reject(error);
    };

    req.on('data', (chunk) => {
      if (done) return;
      total += chunk.length;
      if (total > limit) {
        fail(new HttpError(413, 'Request body is too large.'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      done = true;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', fail);
    req.on('aborted', () => fail(new HttpError(400, 'Request was interrupted.')));
  });
}

async function readJson(req, limit = MAX_JSON_BYTES) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    throw new HttpError(415, 'Expected an application/json request.');
  }
  const body = await readBody(req, limit);
  try {
    return JSON.parse(body.toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, 'Request body contains invalid JSON.');
  }
}

function digest(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

function safeEqual(left, right) {
  return crypto.timingSafeEqual(digest(left), digest(right));
}

function detectImage(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { extension: '.png', mime: 'image/png' };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: '.jpg', mime: 'image/jpeg' };
  }
  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString('ascii');
    if (header === 'GIF87a' || header === 'GIF89a') {
      return { extension: '.gif', mime: 'image/gif' };
    }
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { extension: '.webp', mime: 'image/webp' };
  }
  return null;
}

function firstHeaderValue(req, name) {
  const raw = req.headers[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return String(value || '').split(',')[0].trim();
}

function normalizeIp(value) {
  let ip = String(value || '').trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip.slice(0, 100);
}

export function createApiHandler({
  rootDir = process.cwd(),
  username = process.env.ADMIN_USERNAME || DEFAULT_USERNAME,
  password = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD,
  dataDir = process.env.GENISYS_DATA_DIR || path.join(rootDir, 'data'),
  trustProxy = process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true',
  enforceProduction = false,
} = {}) {
  const effectiveUsername = username || DEFAULT_USERNAME;
  const effectivePassword = password || DEFAULT_PASSWORD;

  if (
    enforceProduction &&
    (!effectivePassword || effectivePassword === DEFAULT_PASSWORD)
  ) {
    throw new Error(
      '[genisys-admin] ADMIN_PASSWORD must be set to a non-default value when NODE_ENV=production.'
    );
  }
  if (!effectivePassword || effectivePassword === DEFAULT_PASSWORD) {
    console.warn('[genisys-admin] Using the default admin password. Set ADMIN_PASSWORD in .env before exposing the site publicly.');
  }

  const store = createContentStore({ dataDir });
  const sessions = new Map();
  const loginAttempts = new Map();
  let lastSessionSweep = 0;

  function sweepSessions(now = Date.now()) {
    if (now - lastSessionSweep < SESSION_SWEEP_INTERVAL_MS && sessions.size < 100) return;
    lastSessionSweep = now;
    for (const [token, session] of sessions) {
      if (session.expiresAt <= now) sessions.delete(token);
    }
  }

  function pruneLoginAttempts(now = Date.now()) {
    for (const [key, record] of loginAttempts) {
      if (record.resetAt <= now) loginAttempts.delete(key);
    }
  }

  function getSession(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[COOKIE_NAME];
    if (!token) return null;
    const session = sessions.get(token);
    if (!session) return null;
    const now = Date.now();
    if (session.expiresAt <= now) {
      sessions.delete(token);
      return null;
    }
    sweepSessions(now);
    return { token, ...session };
  }

  function isSecureRequest(req) {
    if (req.socket?.encrypted) return true;
    return trustProxy && firstHeaderValue(req, 'x-forwarded-proto').toLowerCase() === 'https';
  }

  function sessionCookie(req, token, maxAgeSeconds) {
    return [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'SameSite=Strict',
      'Path=/',
      `Max-Age=${maxAgeSeconds}`,
      ...(isSecureRequest(req) ? ['Secure'] : []),
    ].join('; ');
  }

  function requireAuth(req) {
    const session = getSession(req);
    if (!session) throw new HttpError(401, 'Your admin session has expired. Please sign in again.');
    return session;
  }

  function assertSameOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return;
    let originHost;
    try {
      const parsed = new URL(String(origin));
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('Unsupported origin');
      originHost = parsed.host;
    } catch {
      throw new HttpError(403, 'Request origin could not be verified.');
    }
    const forwardedHost = trustProxy ? firstHeaderValue(req, 'x-forwarded-host') : '';
    const expectedHost = forwardedHost || String(req.headers.host || '').trim();
    if (!expectedHost || originHost.toLowerCase() !== expectedHost.toLowerCase()) {
      throw new HttpError(403, 'Request origin could not be verified.');
    }
  }

  function requireMutation(req) {
    const session = requireAuth(req);
    assertSameOrigin(req);
    if (String(req.headers['x-requested-with'] || '').toLowerCase() !== 'admin') {
      throw new HttpError(403, 'Request origin could not be verified.');
    }
    return session;
  }

  function clientKey(req) {
    let ip = normalizeIp(req.socket?.remoteAddress || '');
    if (trustProxy) {
      const forwarded = firstHeaderValue(req, 'x-forwarded-for');
      if (forwarded) ip = normalizeIp(forwarded);
    }
    return ip || 'unknown';
  }

  function checkLoginLimit(req) {
    const now = Date.now();
    if (loginAttempts.size > 200) pruneLoginAttempts(now);
    const key = clientKey(req);
    const record = loginAttempts.get(key);
    if (!record) return;
    if (record.resetAt <= now) {
      loginAttempts.delete(key);
      return;
    }
    if (record.count >= LOGIN_MAX_ATTEMPTS) {
      const retryAfter = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      throw new HttpError(429, `Too many sign-in attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s).`, {
        'Retry-After': String(retryAfter),
      });
    }
  }

  function recordFailedLogin(req) {
    const key = clientKey(req);
    const now = Date.now();
    const current = loginAttempts.get(key);
    if (!current || current.resetAt <= now) {
      loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    } else {
      current.count += 1;
    }
  }

  async function handleApi(req, res, url) {
    const method = String(req.method || 'GET').toUpperCase();
    const pathname = url.pathname;

    if (pathname === '/api/health' && method === 'GET') {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === '/api/content' && method === 'GET') {
      sendJson(res, 200, await store.getContent());
      return;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      const session = getSession(req);
      if (!session) throw new HttpError(401, 'Not signed in.');
      sendJson(res, 200, { authenticated: true, user: { username: session.username }, expiresAt: session.expiresAt });
      return;
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      checkLoginLimit(req);
      assertSameOrigin(req);
      const body = await readJson(req, 16 * 1024);
      const suppliedUser = typeof body.username === 'string' ? body.username.trim() : '';
      const suppliedPass = typeof body.password === 'string' ? body.password : '';
      const userMatches = suppliedUser.length > 0 && safeEqual(suppliedUser, effectiveUsername);
      const passwordMatches = suppliedPass.length > 0 && safeEqual(suppliedPass, effectivePassword);

      if (!userMatches || !passwordMatches) {
        recordFailedLogin(req);
        throw new HttpError(401, 'Invalid username or password.');
      }

      loginAttempts.delete(clientKey(req));
      const previousToken = parseCookies(req.headers.cookie)[COOKIE_NAME];
      if (previousToken) sessions.delete(previousToken);
      sweepSessions();
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + SESSION_TTL_MS;
      sessions.set(token, { username: effectiveUsername, expiresAt });
      sendJson(
        res,
        200,
        { authenticated: true, user: { username: effectiveUsername }, expiresAt },
        { 'Set-Cookie': sessionCookie(req, token, Math.floor(SESSION_TTL_MS / 1000)) }
      );
      return;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      requireMutation(req);
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[COOKIE_NAME]) sessions.delete(cookies[COOKIE_NAME]);
      sendJson(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
      return;
    }

    const contentMatch = pathname.match(/^\/api\/content\/(events|members|projects)$/);
    if (contentMatch && method === 'PUT') {
      requireMutation(req);
      const resource = contentMatch[1];
      const body = await readJson(req);
      if (!Array.isArray(body.items)) throw new HttpError(400, 'Expected an items array.');
      const updated = await store.updateResource(resource, body.items);
      store.pruneUnusedUploads().catch((error) => {
        console.warn('[genisys-admin] Could not clean up unused uploads:', error.message);
      });
      sendJson(res, 200, updated);
      return;
    }

    if (pathname === '/api/uploads' && method === 'POST') {
      requireMutation(req);
      const declaredType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(declaredType)) {
        throw new HttpError(415, 'Only PNG, JPG, WEBP and GIF images can be uploaded.');
      }
      const buffer = await readBody(req, MAX_UPLOAD_BYTES);
      if (!buffer.length) throw new HttpError(400, 'The uploaded file is empty.');
      const detected = detectImage(buffer);
      if (!detected) throw new HttpError(415, 'The uploaded file is not a valid PNG, JPG, WEBP or GIF image.');

      await fs.mkdir(store.uploadsDir, { recursive: true });
      const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${detected.extension}`;
      await fs.writeFile(path.join(store.uploadsDir, filename), buffer);
      sendJson(res, 201, {
        url: `/uploads/${filename}`,
        filename,
        type: detected.mime,
        size: buffer.length,
      });
      return;
    }

    if (pathname.startsWith('/api/')) {
      throw new HttpError(404, 'API endpoint not found.');
    }

    sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, POST, PUT' });
  }

  async function handleUploadFile(req, res, url) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      sendJson(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
      return;
    }
    let name;
    try {
      name = decodeURIComponent(url.pathname.slice('/uploads/'.length));
    } catch {
      throw new HttpError(400, 'Invalid upload path.');
    }
    if (!/^[a-z0-9][a-z0-9._-]{0,120}$/i.test(name) || name.includes('..')) {
      throw new HttpError(404, 'File not found.');
    }
    const extension = path.extname(name).toLowerCase();
    const mime = MIME_TYPES[extension];
    if (!mime) throw new HttpError(404, 'File not found.');

    let buffer;
    try {
      buffer = await fs.readFile(path.join(store.uploadsDir, name));
    } catch (error) {
      if (error?.code === 'ENOENT') throw new HttpError(404, 'File not found.');
      throw error;
    }
    res.writeHead(200, {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': mime,
      'Content-Length': buffer.length,
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    if (method === 'HEAD') res.end();
    else res.end(buffer);
  }

  async function middleware(req, res, next) {
    const url = new URL(req.url || '/', 'http://localhost');
    const isApi = url.pathname.startsWith('/api/');
    const isUpload = url.pathname.startsWith('/uploads/');
    if (!isApi && !isUpload) {
      if (typeof next === 'function') next();
      return;
    }

    try {
      if (isApi) await handleApi(req, res, url);
      else await handleUploadFile(req, res, url);
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (error instanceof ValidationError) {
        sendJson(res, 400, { error: error.message });
      } else if (error instanceof HttpError) {
        sendJson(res, error.status, { error: error.message }, error.headers);
      } else {
        console.error('[genisys-admin] Unhandled API error:', error);
        sendJson(res, 500, { error: 'Something went wrong on the server. Please try again.' });
      }
    }
  }

  return middleware;
}
