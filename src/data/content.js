import { EVENTS, MEMBERS, PROJECTS } from './site.js';

const clone = (value) => JSON.parse(JSON.stringify(value));
const asText = (value) => (value == null ? '' : String(value));

const defaultContent = {
  events: clone(EVENTS),
  members: clone(MEMBERS),
  projects: clone(PROJECTS),
  updatedAt: null,
};

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function normalizeEvent(event, index) {
  const slug = slugify(event?.slug || event?.title) || `event-${index + 1}`;
  const meta = event?.meta && typeof event.meta === 'object' ? event.meta : {};
  return {
    slug,
    href: `/events/${slug}`,
    title: asText(event?.title) || 'Untitled event',
    date: asText(event?.date),
    time: asText(event?.time),
    venue: asText(event?.venue),
    image: asText(event?.image) || '/images/events/tech-parliament.webp',
    anniversary: Boolean(event?.anniversary),
    description: asText(event?.description),
    meta: {
      dateLong: asText(meta.dateLong),
      timeLong: asText(meta.timeLong),
      venueLong: asText(meta.venueLong),
      hosts: asText(meta.hosts),
      attendance: asText(meta.attendance),
    },
  };
}

function normalizeMember(member) {
  return {
    name: asText(member?.name) || 'Unnamed member',
    position: asText(member?.position) || 'Member',
    year: asText(member?.year),
    image: asText(member?.image),
    linkedin: asText(member?.linkedin),
    whatsapp: asText(member?.whatsapp),
  };
}

function normalizeProject(project) {
  return {
    title: asText(project?.title) || 'Untitled achievement',
    tag: asText(project?.tag),
    description: asText(project?.description),
    stat: asText(project?.stat),
    period: asText(project?.period),
  };
}

function normalizeContent(raw) {
  const value = raw && typeof raw === 'object' ? raw : {};
  return {
    events: Array.isArray(value.events) ? value.events.map(normalizeEvent) : clone(EVENTS),
    members: Array.isArray(value.members) ? value.members.map(normalizeMember) : clone(MEMBERS),
    projects: Array.isArray(value.projects) ? value.projects.map(normalizeProject) : clone(PROJECTS),
    updatedAt: value.updatedAt || null,
  };
}

let content = normalizeContent(defaultContent);
let loadPromise = null;

export async function loadSiteContent() {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    if (typeof fetch !== 'function') return content;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch('/api/content', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Content request failed with ${response.status}`);
      const data = await response.json();
      content = normalizeContent(data);
    } catch {
      content = normalizeContent(defaultContent);
    } finally {
      window.clearTimeout(timer);
    }
    return content;
  })();
  return loadPromise;
}

export function getSiteContent() {
  return content;
}

export function getEventBySlug(slug) {
  return content.events.find((event) => event.slug === slug) || null;
}
