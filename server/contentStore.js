import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { EVENTS, MEMBERS, PROJECTS } from '../src/data/site.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const RESOURCES = ['events', 'members', 'projects'];
const DEFAULT_UPLOAD_GRACE_MS = 24 * 60 * 60 * 1000;

const DEFAULT_CONTENT = {
  version: 1,
  updatedAt: null,
  events: clone(EVENTS),
  members: clone(MEMBERS),
  projects: clone(PROJECTS),
};

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}

function asObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(`${label} has an invalid shape.`);
  }
  return value;
}

function asText(value, label, { max = 500, required = false } = {}) {
  const text = value == null ? '' : String(value).trim();
  if (required && !text) throw new ValidationError(`${label} is required.`);
  if (text.length > max) throw new ValidationError(`${label} must be ${max} characters or fewer.`);
  return text;
}

function asAssetUrl(value, label, { required = false } = {}) {
  const url = asText(value, label, { max: 2000, required });
  if (!url) return '';
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (/^https?:\/\//i.test(url)) return url;
  throw new ValidationError(`${label} must be a site path or an http(s) URL.`);
}

function asOptionalUrl(value, label) {
  const url = asText(value, label, { max: 2000 });
  if (!url) return '';
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (/^https?:\/\//i.test(url)) return url;
  throw new ValidationError(`${label} must be a site path or an http(s) URL.`);
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function normalizeEvent(raw, index, seenSlugs) {
  const item = asObject(raw, `Event ${index + 1}`);
  const title = asText(item.title, `Event ${index + 1} title`, { max: 180, required: true });
  const slug = slugify(asText(item.slug, `Event ${index + 1} slug`, { max: 100 }) || title);
  if (!slug) throw new ValidationError(`Event ${index + 1} needs a valid slug.`);
  if (seenSlugs.has(slug)) throw new ValidationError(`Duplicate event slug "${slug}".`);
  seenSlugs.add(slug);

  const meta = item.meta && typeof item.meta === 'object' && !Array.isArray(item.meta) ? item.meta : {};
  return {
    slug,
    href: `/events/${slug}`,
    title,
    date: asText(item.date, `Event ${index + 1} date`, { max: 80, required: true }),
    time: asText(item.time, `Event ${index + 1} time`, { max: 120 }),
    venue: asText(item.venue, `Event ${index + 1} venue`, { max: 180 }),
    image: asAssetUrl(item.image, `Event ${index + 1} image`, { required: true }),
    anniversary: Boolean(item.anniversary),
    description: asText(item.description, `Event ${index + 1} description`, { max: 200000 }),
    meta: {
      dateLong: asText(meta.dateLong, `Event ${index + 1} long date`, { max: 160 }),
      timeLong: asText(meta.timeLong, `Event ${index + 1} long time`, { max: 160 }),
      venueLong: asText(meta.venueLong, `Event ${index + 1} long venue`, { max: 300 }),
      hosts: asText(meta.hosts, `Event ${index + 1} hosts`, { max: 300 }),
      attendance: asText(meta.attendance, `Event ${index + 1} highlights`, { max: 300 }),
    },
  };
}

function normalizeMember(raw, index) {
  const item = asObject(raw, `Member ${index + 1}`);
  return {
    name: asText(item.name, `Member ${index + 1} name`, { max: 120, required: true }),
    position: asText(item.position, `Member ${index + 1} position`, { max: 80 }) || 'Member',
    year: asText(item.year, `Member ${index + 1} year`, { max: 80 }),
    image: asAssetUrl(item.image, `Member ${index + 1} image`, { required: true }),
    linkedin: asOptionalUrl(item.linkedin, `Member ${index + 1} LinkedIn URL`),
    whatsapp: asOptionalUrl(item.whatsapp, `Member ${index + 1} WhatsApp URL`),
  };
}

function normalizeProject(raw, index) {
  const item = asObject(raw, `Achievement ${index + 1}`);
  return {
    title: asText(item.title, `Achievement ${index + 1} title`, { max: 160, required: true }),
    tag: asText(item.tag, `Achievement ${index + 1} tag`, { max: 80 }),
    description: asText(item.description, `Achievement ${index + 1} description`, { max: 4000 }),
    stat: asText(item.stat, `Achievement ${index + 1} highlight`, { max: 120 }),
    period: asText(item.period, `Achievement ${index + 1} period`, { max: 80 }),
  };
}

export function normalizeResource(resource, items) {
  if (!RESOURCES.includes(resource)) throw new ValidationError('Unknown content section.');
  if (!Array.isArray(items)) throw new ValidationError('Content must be an array.');
  if (items.length > 300) throw new ValidationError('Too many items in this section.');

  if (resource === 'events') {
    const seenSlugs = new Set();
    return items.map((item, index) => normalizeEvent(item, index, seenSlugs));
  }
  if (resource === 'members') return items.map(normalizeMember);
  return items.map(normalizeProject);
}

export function normalizeContent(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  return {
    version: 1,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null,
    events: normalizeResource('events', Array.isArray(value.events) ? value.events : DEFAULT_CONTENT.events),
    members: normalizeResource('members', Array.isArray(value.members) ? value.members : DEFAULT_CONTENT.members),
    projects: normalizeResource('projects', Array.isArray(value.projects) ? value.projects : DEFAULT_CONTENT.projects),
  };
}

export function createContentStore({ dataDir }) {
  const contentFile = path.join(dataDir, 'content.json');
  const uploadsDir = path.join(dataDir, 'uploads');
  let cachePromise = null;
  let mutationQueue = Promise.resolve();

  async function loadFromDisk() {
    try {
      const raw = await fs.readFile(contentFile, 'utf8');
      return normalizeContent(JSON.parse(raw));
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        console.warn('[genisys-admin] Could not read content.json, using bundled defaults:', error.message);
      }
      return clone(DEFAULT_CONTENT);
    }
  }

  async function load() {
    if (!cachePromise) cachePromise = loadFromDisk();
    return cachePromise;
  }

  async function write(content) {
    await fs.mkdir(dataDir, { recursive: true });
    const tempFile = `${contentFile}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    try {
      await fs.writeFile(tempFile, `${JSON.stringify(content, null, 2)}\n`, 'utf8');
      await fs.rename(tempFile, contentFile);
    } catch (error) {
      await fs.rm(tempFile, { force: true }).catch(() => {});
      throw error;
    }
  }

  function enqueue(task) {
    const result = mutationQueue.then(task, task);
    mutationQueue = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  return {
    uploadsDir,
    async getContent() {
      return clone(await load());
    },
    updateResource(resource, items) {
      return enqueue(async () => {
        const current = clone(await load());
        current[resource] = normalizeResource(resource, items);
        current.updatedAt = new Date().toISOString();
        await write(current);
        cachePromise = Promise.resolve(current);
        return clone(current);
      });
    },
    async pruneUnusedUploads({ maxAgeMs = DEFAULT_UPLOAD_GRACE_MS } = {}) {
      let entries;
      try {
        entries = await fs.readdir(uploadsDir, { withFileTypes: true });
      } catch (error) {
        if (error?.code === 'ENOENT') return [];
        throw error;
      }
      const serialized = JSON.stringify(await load());
      const cutoff = Date.now() - maxAgeMs;
      const removed = [];
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const name = entry.name;
        if (serialized.includes(`/uploads/${name}`)) continue;
        const filePath = path.join(uploadsDir, name);
        try {
          const stat = await fs.stat(filePath);
          if (stat.mtimeMs > cutoff) continue;
          await fs.rm(filePath, { force: true });
          removed.push(name);
        } catch (error) {
          if (error?.code !== 'ENOENT') {
            console.warn(`[genisys-admin] Could not prune upload ${name}:`, error.message);
          }
        }
      }
      return removed;
    },
  };
}
