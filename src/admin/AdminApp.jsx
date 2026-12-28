import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './admin.css';

const ROUTES = [
  { id: 'overview', path: '/admin', label: 'Overview', icon: 'overview' },
  { id: 'events', path: '/admin/events', label: 'Events', icon: 'events' },
  { id: 'members', path: '/admin/members', label: 'Members', icon: 'members' },
  { id: 'achievements', path: '/admin/achievements', label: 'Achievements', icon: 'achievements' },
];

const RESOURCE_META = {
  events: {
    id: 'events',
    routeId: 'events',
    label: 'Events',
    plural: 'events',
    singular: 'event',
    title: 'Events',
    icon: 'events',
    description: 'Manage the recent events list, event cards, detail pages and recap markdown.',
  },
  members: {
    id: 'members',
    routeId: 'members',
    label: 'Team members',
    plural: 'members',
    singular: 'member',
    title: 'Team members',
    icon: 'members',
    description: 'Update leads, coordinators and members. The first two people with a position starting with "Lead" are featured as leads.',
  },
  projects: {
    id: 'projects',
    routeId: 'achievements',
    label: 'Achievements',
    plural: 'achievements',
    singular: 'achievement',
    title: 'Achievements',
    icon: 'achievements',
    description: 'Edit the achievement cards shown in the rotating showcase on the Achievements page.',
  },
};

const RESOURCE_KEYS = ['events', 'members', 'projects'];

const ICON_PATHS = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  events: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2.5" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  members: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  achievements: (
    <>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
    </>
  ),
  external: (
    <>
      <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  trash: (
    <>
      <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </>
  ),
  arrowUp: <path d="m18 15-6-6-6 6" />,
  arrowDown: <path d="m6 9 6 6 6-6" />,
  upload: (
    <>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
    </>
  ),
  check: <path d="m20 6-11 11-5-5" />,
  alert: (
    <>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.9 4.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3 4.1M6.6 6.6A18 18 0 0 0 2 12s3.6 7 10 7a10.5 10.5 0 0 0 4.3-.9" />
      <path d="M14.1 14.1a3 3 0 0 1-4.2-4.2M2 2l20 20" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="2.5" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m21 15-5-5L5 20" />
    </>
  ),
};

function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

const clone = (value) => JSON.parse(JSON.stringify(value));
let keySeed = 0;
const makeKey = () => `item-${Date.now().toString(36)}-${(keySeed += 1).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function withKeys(items) {
  return (Array.isArray(items) ? items : []).map((item) => ({ ...clone(item), _key: makeKey() }));
}

function cloneItems(items) {
  return items.map((item) => ({ ...clone(item), _key: item._key }));
}

function cloneEditorState(state) {
  return {
    events: cloneItems(state.events),
    members: cloneItems(state.members),
    projects: cloneItems(state.projects),
  };
}

function editorStateFromApi(data) {
  return {
    events: withKeys(data?.events),
    members: withKeys(data?.members),
    projects: withKeys(data?.projects),
  };
}

function stripKeys(items) {
  return items.map(({ _key, ...item }) => item);
}

function firstKeys(state) {
  return {
    events: state.events[0]?._key || null,
    members: state.members[0]?._key || null,
    projects: state.projects[0]?._key || null,
  };
}

function routeFromPath(pathname) {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ROUTES.find((route) => route.path === normalized) || null;
}

function formatDate(value) {
  if (!value) return 'Bundled defaults';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function positionKind(position) {
  const value = String(position || '').trim().toLowerCase();
  if (value.startsWith('lead')) return 'Lead';
  if (value.startsWith('coordinator')) return 'Coordinator';
  return 'Member';
}

async function apiRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, { credentials: 'same-origin', ...options });
  } catch {
    const error = new Error('Could not reach the admin service. Check that the site server is running.');
    error.code = 'SERVICE_UNAVAILABLE';
    throw error;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed with status ${response.status}.`);
    error.status = response.status;
    throw error;
  }
  if (data === null) {
    const error = new Error('The admin service is unavailable. Run the site through npm run dev, npm run preview or npm start.');
    error.code = 'SERVICE_UNAVAILABLE';
    throw error;
  }
  return data;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function buildDateValue(year, month, day) {
  const date = new Date(year, month - 1, day);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDatePickerValue(item, meta) {
  const monthIndex = (name) => MONTH_NAMES.findIndex((month) => month.toLowerCase().startsWith(String(name || '').toLowerCase().slice(0, 3)));
  const parse = (value, fallbackYear) => {
    const text = String(value || '').trim();
    if (!text) return '';

    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      return buildDateValue(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }

    const dayFirst = text.match(/\b(\d{1,2})\s+([A-Za-z]+)(?:,?\s+(\d{4}))?\b/);
    if (dayFirst) {
      const month = monthIndex(dayFirst[2]) + 1;
      if (month > 0) {
        const year = dayFirst[3] ? Number(dayFirst[3]) : fallbackYear;
        return buildDateValue(year, month, Number(dayFirst[1]));
      }
    }

    const monthFirst = text.match(/\b([A-Za-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/);
    if (monthFirst) {
      const month = monthIndex(monthFirst[1]) + 1;
      if (month > 0) {
        const year = monthFirst[3] ? Number(monthFirst[3]) : fallbackYear;
        return buildDateValue(year, month, Number(monthFirst[2]));
      }
    }
    return '';
  };

  return parse(meta?.dateLong, new Date().getFullYear()) || parse(item?.date, new Date().getFullYear());
}

function formatDateLabels(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!buildDateValue(year, month, day)) return null;
  const monthName = MONTH_NAMES[month - 1];
  return {
    short: `${monthName.slice(0, 3)} ${day}`,
    long: `${day} ${monthName} ${year}`,
  };
}

function parseTimePickerValue(item, meta) {
  const parse = (value) => {
    const text = String(value || '');
    const match = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?\b/i);
    if (match) {
      let hours = Number(match[1]);
      const minutes = Number(match[2] || 0);
      if (hours < 1 || hours > 12 || minutes > 59) return '';
      const meridiem = match[3].toLowerCase();
      if (meridiem === 'a' && hours === 12) hours = 0;
      if (meridiem === 'p' && hours !== 12) hours += 12;
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }
    const bare = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (bare) return `${String(Number(bare[1])).padStart(2, '0')}:${bare[2]}`;
    return '';
  };
  return parse(item?.time) || parse(meta?.timeLong);
}

function formatTime12(value) {
  const match = String(value || '').match(/^(\d{2}):(\d{2})$/);
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return '';
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${meridiem}`;
}

function replaceTimeInLabel(label, formatted) {
  const text = String(label || '');
  const pattern = /\b\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?\b|\b(?:[01]?\d|2[0-3]):[0-5]\d\b/i;
  if (pattern.test(text)) return text.replace(pattern, formatted);
  return formatted;
}

function Field({ label, hint, required, children, className = '' }) {
  return (
    <label className={`adm-field ${className}`}>
      <span className="adm-label-row">
        <span className="adm-label">
          {label}
          {required ? <span className="adm-required" aria-hidden="true"> *</span> : null}
        </span>
        {hint ? <span className="adm-hint">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}

function ImageField({ label, value, onChange, hint, onAuthExpired, notify }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a PNG, JPG, WEBP or GIF image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('The image must be 6 MB or smaller.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const data = await apiRequest('/api/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': file.type,
          'X-Requested-With': 'admin',
        },
        body: file,
      });
      onChange(data.url);
      notify?.('Image uploaded. Save this section to publish it.', 'success');
    } catch (err) {
      if (err.status === 401) onAuthExpired?.();
      else setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="adm-field">
      <span className="adm-label-row">
        <span className="adm-label">{label}</span>
        {hint ? <span className="adm-hint">{hint}</span> : null}
      </span>
      <div className="adm-image-field">
        <div className="adm-image-preview">
          {value ? (
            <img src={value} alt="" />
          ) : (
            <span className="adm-image-preview__empty">
              <Icon name="image" size={22} />
              No image
            </span>
          )}
        </div>
        <div className="adm-image-controls">
          <input
            className="adm-input"
            type="text"
            value={value || ''}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/images/events/example.webp"
            aria-label={`${label} URL`}
            spellCheck="false"
          />
          <div className="adm-image-actions">
            <button
              type="button"
              className="adm-btn adm-btn--small"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              <Icon name="upload" size={15} />
              {uploading ? 'Uploading...' : 'Upload image'}
            </button>
            <span className="adm-hint">PNG, JPG, WEBP or GIF · max 6 MB</span>
          </div>
          {error ? <p className="adm-field-error" role="alert">{error}</p> : null}
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            hidden
            onChange={handleFile}
          />
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin, notice, onDismissNotice }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter both your username and password.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="adm-login">
      <div className="adm-login__grid" aria-hidden="true" />
      <div className="adm-login__glow adm-login__glow--one" aria-hidden="true" />
      <div className="adm-login__glow adm-login__glow--two" aria-hidden="true" />
      <div className="adm-login__card">
        <a className="adm-login__brand" href="/" aria-label="Back to Genisys website">
          <img src="/images/branding/genisys-mark.png" alt="" width="44" height="44" />
          <span>
            <strong>GENISYS</strong>
            <small>SUIIT · Admin Console</small>
          </span>
        </a>

        <span className="adm-eyebrow"><Icon name="lock" size={13} /> Restricted access</span>
        <h1 className="adm-login__title">Admin sign in</h1>
        <p className="adm-login__lead">
          Sign in with your administrator credentials to manage events, team members and achievements.
        </p>

        {notice ? (
          <div className="adm-alert adm-alert--info" role="status">
            <Icon name="alert" size={16} />
            <span>{notice}</span>
            <button type="button" className="adm-alert__close" onClick={onDismissNotice} aria-label="Dismiss message">×</button>
          </div>
        ) : null}

        <form className="adm-login__form" onSubmit={submit} noValidate>
          <label className="adm-field">
            <span className="adm-label">Username</span>
            <span className="adm-input-wrap">
              <Icon name="user" size={16} />
              <input
                className="adm-input adm-input--with-icon"
                type="text"
                name="username"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Administrator username"
                disabled={submitting}
              />
            </span>
          </label>

          <label className="adm-field">
            <span className="adm-label">Password</span>
            <span className="adm-input-wrap">
              <Icon name="lock" size={16} />
              <input
                className="adm-input adm-input--with-icon adm-input--with-action"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                disabled={submitting}
              />
              <button
                type="button"
                className="adm-input-action"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
              </button>
            </span>
          </label>

          {error ? (
            <div className="adm-alert adm-alert--error" role="alert">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          ) : null}

          <button type="submit" className="adm-btn adm-btn--primary adm-btn--block" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
            {!submitting ? <Icon name="arrowRight" size={16} /> : null}
          </button>
        </form>

        <div className="adm-login__footer">
          <a href="/">← Back to website</a>
          <span>Protected area · Authorized admins only</span>
        </div>
      </div>
    </div>
  );
}

function OverviewPage({ saved, draft, updatedAt, dirty, onNavigate }) {
  const counts = {
    events: saved.events.length,
    members: saved.members.length,
    projects: saved.projects.length,
  };
  const leadCount = saved.members.filter((member) => positionKind(member.position) === 'Lead').length;
  const coordinatorCount = saved.members.filter((member) => positionKind(member.position) === 'Coordinator').length;
  const dirtySections = Object.entries(RESOURCE_META)
    .filter(([key]) => dirty[key])
    .map(([, meta]) => meta.label);

  const stats = [
    {
      key: 'events',
      label: 'Published events',
      value: counts.events,
      note: 'Shown on home and /events',
      icon: 'events',
      route: 'events',
    },
    {
      key: 'members',
      label: 'Team members',
      value: counts.members,
      note: `${leadCount} lead${leadCount === 1 ? '' : 's'} · ${coordinatorCount} coordinator${coordinatorCount === 1 ? '' : 's'}`,
      icon: 'members',
      route: 'members',
    },
    {
      key: 'projects',
      label: 'Achievements',
      value: counts.projects,
      note: 'Cards on /achievements',
      icon: 'achievements',
      route: 'achievements',
    },
  ];

  return (
    <div className="adm-page">
      <header className="adm-pagehead">
        <div>
          <span className="adm-eyebrow">Dashboard</span>
          <h1 className="adm-title">Content overview</h1>
          <p className="adm-lead">
            Update the live website content from one place. Changes are written to the server as soon as you save a section.
          </p>
        </div>
        <div className="adm-updated">
          <span className="adm-updated__dot" aria-hidden="true" />
          <span>
            <small>Last published</small>
            <strong>{formatDate(updatedAt)}</strong>
          </span>
        </div>
      </header>

      {dirtySections.length ? (
        <div className="adm-alert adm-alert--warning" role="status">
          <Icon name="alert" size={16} />
          <span>
            Unsaved changes in {dirtySections.join(', ')}. Open the section and select <strong>Save changes</strong> to publish.
          </span>
        </div>
      ) : null}

      <section className="adm-stats" aria-label="Content summary">
        {stats.map((stat) => (
          <button
            type="button"
            key={stat.key}
            className="adm-stat-card"
            onClick={() => onNavigate(stat.route)}
          >
            <span className="adm-stat-card__icon"><Icon name={stat.icon} size={20} /></span>
            <span className="adm-stat-card__label">{stat.label}</span>
            <strong className="adm-stat-card__value">{stat.value}</strong>
            <span className="adm-stat-card__note">{stat.note}</span>
            <span className="adm-stat-card__link">Manage <Icon name="arrowRight" size={14} /></span>
          </button>
        ))}
      </section>

      <div className="adm-overview-grid">
        <section className="adm-panel">
          <div className="adm-panel__head">
            <div>
              <span className="adm-eyebrow">Quick actions</span>
              <h2 className="adm-panel__title">Jump into a section</h2>
            </div>
          </div>
          <div className="adm-quick-list">
            {Object.entries(RESOURCE_META).map(([key, meta]) => (
              <button
                type="button"
                key={key}
                className="adm-quick-row"
                onClick={() => onNavigate(meta.routeId)}
              >
                <span className="adm-quick-row__icon"><Icon name={meta.icon} size={18} /></span>
                <span className="adm-quick-row__text">
                  <strong>{meta.label}</strong>
                  <small>
                    {key === 'events' && 'Add events, update dates, venues, posters and recap write-ups.'}
                    {key === 'members' && 'Feature leads, edit roles and update LinkedIn and WhatsApp links.'}
                    {key === 'projects' && 'Update achievement highlights, tags, periods and descriptions.'}
                  </small>
                </span>
                <span className="adm-quick-row__count">
                  {dirty[key] ? <em>Unsaved</em> : null}
                  {counts[key]} <Icon name="arrowRight" size={15} />
                </span>
              </button>
            ))}
          </div>
        </section>

        <aside className="adm-panel adm-panel--subtle">
          <div className="adm-panel__head">
            <div>
              <span className="adm-eyebrow">How it works</span>
              <h2 className="adm-panel__title">Publishing checklist</h2>
            </div>
          </div>
          <ol className="adm-checklist">
            <li>
              <span>1</span>
              <div>
                <strong>Edit the section</strong>
                <p>Changes stay as a draft in this browser until you save them.</p>
              </div>
            </li>
            <li>
              <span>2</span>
              <div>
                <strong>Save changes</strong>
                <p>The server validates the content and writes it to persistent storage.</p>
              </div>
            </li>
            <li>
              <span>3</span>
              <div>
                <strong>View the website</strong>
                <p>The public pages load the updated list immediately on their next visit.</p>
              </div>
            </li>
          </ol>
          <div className="adm-preview-links">
            <a href="/events" target="_blank" rel="noopener noreferrer">Open /events <Icon name="external" size={13} /></a>
            <a href="/members" target="_blank" rel="noopener noreferrer">Open /members <Icon name="external" size={13} /></a>
            <a href="/achievements" target="_blank" rel="noopener noreferrer">Open /achievements <Icon name="external" size={13} /></a>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ResourceList({ meta, items, selectedKey, onSelect, onAdd, onDelete, onMove, getItemText, getThumb, saving = false }) {
  return (
    <section className="adm-panel adm-list" aria-label={`${meta.title} list`}>
      <div className="adm-list__head">
        <div>
          <span className="adm-eyebrow">List</span>
          <h2 className="adm-panel__title">
            {items.length} {items.length === 1 ? meta.singular : meta.plural}
          </h2>
        </div>
        <button type="button" className="adm-btn adm-btn--primary adm-btn--small" onClick={onAdd} disabled={saving}>
          <Icon name="plus" size={15} />
          Add {meta.singular}
        </button>
      </div>

      {items.length ? (
        <div className="adm-list__items" role="list">
          {items.map((item, index) => {
            const { title, subtitle } = getItemText(item);
            const active = item._key === selectedKey;
            const thumb = getThumb(item);
            return (
              <div key={item._key} className={`adm-list-item${active ? ' is-active' : ''}`} role="listitem">
                <button
                  type="button"
                  className="adm-list-item__main"
                  onClick={() => onSelect(item._key)}
                  aria-pressed={active}
                >
                  <span className="adm-list-item__thumb">
                    {thumb ? <img src={thumb} alt="" /> : <Icon name={meta.icon} size={18} />}
                  </span>
                  <span className="adm-list-item__text">
                    <strong>{title || 'Untitled'}</strong>
                    {subtitle ? <small>{subtitle}</small> : null}
                  </span>
                </button>
                <div className="adm-list-item__actions">
                  <button
                    type="button"
                    className="adm-icon-btn"
                    onClick={() => onMove(item._key, -1)}
                    disabled={saving || index === 0}
                    aria-label={`Move ${title || meta.singular} up`}
                    title="Move up"
                  >
                    <Icon name="arrowUp" size={14} />
                  </button>
                  <button
                    type="button"
                    className="adm-icon-btn"
                    onClick={() => onMove(item._key, 1)}
                    disabled={saving || index === items.length - 1}
                    aria-label={`Move ${title || meta.singular} down`}
                    title="Move down"
                  >
                    <Icon name="arrowDown" size={14} />
                  </button>
                  <button
                    type="button"
                    className="adm-icon-btn adm-icon-btn--danger"
                    onClick={() => onDelete(item._key)}
                    disabled={saving}
                    aria-label={`Delete ${title || meta.singular}`}
                    title="Delete"
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="adm-list__empty">
          <span className="adm-empty-icon"><Icon name={meta.icon} size={22} /></span>
          <strong>No {meta.label.toLowerCase()} yet</strong>
          <p>Add your first {meta.singular} to get started.</p>
          <button type="button" className="adm-btn adm-btn--primary adm-btn--small" onClick={onAdd} disabled={saving}>
            <Icon name="plus" size={15} />
            Add {meta.singular}
          </button>
        </div>
      )}
    </section>
  );
}

function ResourceEditorLayout({
  meta,
  items,
  selectedKey,
  onSelect,
  onAdd,
  onDelete,
  onMove,
  getItemText,
  getThumb,
  dirty,
  saving,
  error,
  onSave,
  onDiscard,
  children,
}) {
  return (
    <div className="adm-page">
      <header className="adm-pagehead adm-pagehead--editor">
        <div>
          <span className="adm-eyebrow"><Icon name={meta.icon} size={13} /> {meta.label}</span>
          <h1 className="adm-title">{meta.title}</h1>
          <p className="adm-lead">{meta.description}</p>
        </div>
        <div className="adm-savebar">
          {dirty ? <span className="adm-unsaved-pill">Unsaved changes</span> : <span className="adm-saved-pill"><Icon name="check" size={13} /> Saved</span>}
          <button type="button" className="adm-btn" onClick={onDiscard} disabled={!dirty || saving}>
            Discard
          </button>
          <button type="button" className="adm-btn adm-btn--primary" onClick={onSave} disabled={!dirty || saving}>
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </header>

      {error ? (
        <div className="adm-alert adm-alert--error" role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="adm-editor-grid">
        <ResourceList
          meta={meta}
          items={items}
          selectedKey={selectedKey}
          onSelect={onSelect}
          onAdd={onAdd}
          onDelete={onDelete}
          onMove={onMove}
          getItemText={getItemText}
          getThumb={getThumb}
          saving={saving}
        />
        <section className="adm-panel adm-form-card" aria-label={`Edit ${meta.singular}`}>
          {children}
        </section>
      </div>
    </div>
  );
}

function EventEditorForm({ item, onChange, onAuthExpired, notify }) {
  const meta = item.meta || {};
  const setMeta = (key, value) => onChange({ meta: { ...meta, [key]: value } });
  const datePickerValue = parseDatePickerValue(item, meta);
  const timePickerValue = parseTimePickerValue(item, meta);

  const applyDatePicker = (event) => {
    const labels = formatDateLabels(event.target.value);
    if (!labels) return;
    onChange({ date: labels.short, meta: { ...meta, dateLong: labels.long } });
  };

  const applyTimePicker = (event) => {
    if (!event.target.value) return;
    const formatted = formatTime12(event.target.value);
    if (!formatted) return;
    onChange({
      time: replaceTimeInLabel(item.time, formatted),
      meta: { ...meta, timeLong: replaceTimeInLabel(meta.timeLong, formatted) },
    });
  };

  return (
    <div className="adm-form">
      <div className="adm-form__head">
        <div>
          <span className="adm-eyebrow">Editing event</span>
          <h2 className="adm-panel__title">{item.title || 'Untitled event'}</h2>
        </div>
      </div>

      <fieldset className="adm-fieldset">
        <legend>Event card</legend>
        <div className="adm-grid-2">
          <Field label="Title" required className="adm-col-span-2">
            <input
              className="adm-input"
              type="text"
              value={item.title || ''}
              onChange={(event) => onChange({ title: event.target.value })}
              placeholder="HackVerse 3.0"
            />
          </Field>

          <Field label="Slug" hint="Used in /events/your-slug" className="adm-col-span-2">
            <div className="adm-slug-input">
              <span>/events/</span>
              <input
                className="adm-input"
                type="text"
                value={item.slug || ''}
                onChange={(event) => onChange({ slug: event.target.value })}
                placeholder="auto-generated-from-title"
                spellCheck="false"
              />
            </div>
          </Field>

          <Field label="Event date" hint="Pick from the calendar">
            <input
              className="adm-input adm-input--picker"
              type="date"
              value={datePickerValue}
              onChange={applyDatePicker}
              aria-label="Event date selector"
            />
          </Field>
          <Field label="Event time" hint="Pick from the clock">
            <input
              className="adm-input adm-input--picker"
              type="time"
              value={timePickerValue}
              onChange={applyTimePicker}
              aria-label="Event time selector"
            />
          </Field>
          <Field label="Short date" hint="Card label · auto-filled by picker" required>
            <input
              className="adm-input"
              type="text"
              value={item.date || ''}
              onChange={(event) => onChange({ date: event.target.value })}
              placeholder="Oct 7"
            />
          </Field>
          <Field label="Short time" hint="Card label · auto-filled by picker">
            <input
              className="adm-input"
              type="text"
              value={item.time || ''}
              onChange={(event) => onChange({ time: event.target.value })}
              placeholder="10:00 AM onwards"
            />
          </Field>
          <Field label="Short venue" className="adm-col-span-2">
            <input
              className="adm-input"
              type="text"
              value={item.venue || ''}
              onChange={(event) => onChange({ venue: event.target.value })}
              placeholder="Seminar Hall"
            />
          </Field>
        </div>

        <ImageField
          label="Poster / cover image"
          hint="Shown on cards and the event page"
          value={item.image || ''}
          onChange={(value) => onChange({ image: value })}
          onAuthExpired={onAuthExpired}
          notify={notify}
        />

        <label className="adm-check">
          <input
            type="checkbox"
            checked={Boolean(item.anniversary)}
            onChange={(event) => onChange({ anniversary: event.target.checked })}
          />
          <span>
            <strong>Show 16 year celebration badge</strong>
            <small>Adds the gold anniversary styling to this event card and detail page.</small>
          </span>
        </label>
      </fieldset>

      <fieldset className="adm-fieldset">
        <legend>Event detail page</legend>
        <div className="adm-grid-2">
          <Field label="Full date" hint="Detail label · auto-filled by picker">
            <input
              className="adm-input"
              type="text"
              value={meta.dateLong || ''}
              onChange={(event) => setMeta('dateLong', event.target.value)}
              placeholder="7 October 2026"
            />
          </Field>
          <Field label="Full time" hint="Detail label · auto-filled by picker">
            <input
              className="adm-input"
              type="text"
              value={meta.timeLong || ''}
              onChange={(event) => setMeta('timeLong', event.target.value)}
              placeholder="10:00 AM onwards"
            />
          </Field>
          <Field label="Full venue" className="adm-col-span-2">
            <input
              className="adm-input"
              type="text"
              value={meta.venueLong || ''}
              onChange={(event) => setMeta('venueLong', event.target.value)}
              placeholder="Seminar Hall, SUIIT, Burla"
            />
          </Field>
          <Field label="Hosts">
            <input
              className="adm-input"
              type="text"
              value={meta.hosts || ''}
              onChange={(event) => setMeta('hosts', event.target.value)}
              placeholder="AWS SBG SUIIT"
            />
          </Field>
          <Field label="Highlights">
            <input
              className="adm-input"
              type="text"
              value={meta.attendance || ''}
              onChange={(event) => setMeta('attendance', event.target.value)}
              placeholder="1,200+ students"
            />
          </Field>
        </div>
      </fieldset>

      <fieldset className="adm-fieldset">
        <legend>Recap / description</legend>
        <Field
          label="Markdown content"
          hint={`${(item.description || '').length.toLocaleString()} characters · Markdown supported`}
        >
          <textarea
            className="adm-input adm-textarea adm-textarea--tall"
            value={item.description || ''}
            onChange={(event) => onChange({ description: event.target.value })}
            placeholder={'# Event recap\n\nWrite the event summary here. Use **bold**, lists, links and headings.'}
            spellCheck="false"
          />
        </Field>
      </fieldset>
    </div>
  );
}

function MemberEditorForm({ item, onChange, onAuthExpired, notify }) {
  return (
    <div className="adm-form">
      <div className="adm-form__head">
        <div>
          <span className="adm-eyebrow">Editing member</span>
          <h2 className="adm-panel__title">{item.name || 'Unnamed member'}</h2>
        </div>
        <span className={`adm-role-badge adm-role-badge--${positionKind(item.position).toLowerCase()}`}>
          {positionKind(item.position)}
        </span>
      </div>

      <fieldset className="adm-fieldset">
        <legend>Profile</legend>
        <div className="adm-grid-2">
          <Field label="Full name" required>
            <input
              className="adm-input"
              type="text"
              value={item.name || ''}
              onChange={(event) => onChange({ name: event.target.value })}
              placeholder="Bibhuprasad Samal"
            />
          </Field>
          <Field label="Year / batch">
            <input
              className="adm-input"
              type="text"
              value={item.year || ''}
              onChange={(event) => onChange({ year: event.target.value })}
              placeholder="Pre-Final Year"
            />
          </Field>
          <Field
            label="Position"
            hint="Lead roles appear in the large top row"
            className="adm-col-span-2"
          >
            <input
              className="adm-input"
              type="text"
              list="adm-member-positions"
              value={item.position || ''}
              onChange={(event) => onChange({ position: event.target.value })}
              placeholder="Lead 2026-27, Coordinator or Member"
            />
            <datalist id="adm-member-positions">
              <option value="Lead 2026-27" />
              <option value="Coordinator" />
              <option value="Member" />
            </datalist>
          </Field>
        </div>

        <ImageField
          label="Portrait image"
          hint="Square or portrait photos work best"
          value={item.image || ''}
          onChange={(value) => onChange({ image: value })}
          onAuthExpired={onAuthExpired}
          notify={notify}
        />
      </fieldset>

      <fieldset className="adm-fieldset">
        <legend>Social links</legend>
        <div className="adm-grid-2">
          <Field label="LinkedIn URL" className="adm-col-span-2">
            <input
              className="adm-input"
              type="url"
              value={item.linkedin || ''}
              onChange={(event) => onChange({ linkedin: event.target.value })}
              placeholder="https://www.linkedin.com/in/username"
              spellCheck="false"
            />
          </Field>
          <Field label="WhatsApp URL" hint="Use the wa.me format" className="adm-col-span-2">
            <input
              className="adm-input"
              type="url"
              value={item.whatsapp || ''}
              onChange={(event) => onChange({ whatsapp: event.target.value })}
              placeholder="https://wa.me/919337344133"
              spellCheck="false"
            />
          </Field>
        </div>
      </fieldset>
    </div>
  );
}

function AchievementEditorForm({ item, onChange }) {
  return (
    <div className="adm-form">
      <div className="adm-form__head">
        <div>
          <span className="adm-eyebrow">Editing achievement</span>
          <h2 className="adm-panel__title">{item.title || 'Untitled achievement'}</h2>
        </div>
      </div>

      <fieldset className="adm-fieldset">
        <legend>Card content</legend>
        <div className="adm-grid-2">
          <Field label="Title" required className="adm-col-span-2">
            <input
              className="adm-input"
              type="text"
              value={item.title || ''}
              onChange={(event) => onChange({ title: event.target.value })}
              placeholder="HackVerse 2.0"
            />
          </Field>
          <Field label="Tag / category">
            <input
              className="adm-input"
              type="text"
              value={item.tag || ''}
              onChange={(event) => onChange({ tag: event.target.value })}
              placeholder="Hackathon"
            />
          </Field>
          <Field label="Period">
            <input
              className="adm-input"
              type="text"
              value={item.period || ''}
              onChange={(event) => onChange({ period: event.target.value })}
              placeholder="Feb 2026"
            />
          </Field>
          <Field label="Highlight / stat" hint="Shown at the bottom of the card" className="adm-col-span-2">
            <input
              className="adm-input"
              type="text"
              value={item.stat || ''}
              onChange={(event) => onChange({ stat: event.target.value })}
              placeholder="₹1,15,000 prize pool"
            />
          </Field>
          <Field label="Description" className="adm-col-span-2">
            <textarea
              className="adm-input adm-textarea"
              value={item.description || ''}
              onChange={(event) => onChange({ description: event.target.value })}
              placeholder="Describe what the team achieved and why it matters."
            />
          </Field>
        </div>
      </fieldset>
    </div>
  );
}

const NEW_ITEMS = {
  events: () => ({
    slug: '',
    title: 'New event',
    date: '',
    time: '',
    venue: '',
    image: '/images/events/tech-parliament.webp',
    anniversary: false,
    description: '',
    meta: {
      dateLong: '',
      timeLong: '',
      venueLong: '',
      hosts: '',
      attendance: '',
    },
  }),
  members: () => ({
    name: 'New member',
    position: 'Coordinator',
    year: '',
    image: '/images/members/aarav-sharma.svg',
    linkedin: '',
    whatsapp: '',
  }),
  projects: () => ({
    title: 'New achievement',
    tag: '',
    description: '',
    stat: '',
    period: '',
  }),
};

function AdminApp() {
  const initialRoute = routeFromPath(window.location.pathname) || ROUTES[0];
  const [routeId, setRouteId] = useState(initialRoute.id);
  const [authState, setAuthState] = useState('checking');
  const [user, setUser] = useState(null);
  const [loginNotice, setLoginNotice] = useState('');
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [selected, setSelected] = useState({ events: null, members: null, projects: null });
  const [savingResource, setSavingResource] = useState(null);
  const [pageError, setPageError] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(0);

  const currentRoute = ROUTES.find((route) => route.id === routeId) || ROUTES[0];

  const showToast = useCallback((message, type = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const hydrate = useCallback((data, nextUser) => {
    const next = editorStateFromApi(data);
    setSaved(next);
    setDraft(cloneEditorState(next));
    setSelected(firstKeys(next));
    setUpdatedAt(data.updatedAt || null);
    if (nextUser) setUser(nextUser);
    setPageError(null);
  }, []);

  const handleAuthExpired = useCallback((message = 'Your session has ended. Please sign in again.') => {
    setAuthState('out');
    setUser(null);
    setSaved(null);
    setDraft(null);
    setSelected({ events: null, members: null, projects: null });
    setSavingResource(null);
    setLoginNotice(message);
    if (window.location.pathname !== '/admin') history.replaceState({}, '', '/admin');
    setRouteId('overview');
  }, []);

  const loadContentAndEnter = useCallback(async (nextUser) => {
    const data = await apiRequest('/api/content');
    hydrate(data, nextUser);
    setAuthState('in');
    setLoginNotice('');
  }, [hydrate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await apiRequest('/api/auth/me');
        if (cancelled) return;
        const data = await apiRequest('/api/content');
        if (cancelled) return;
        hydrate(data, me.user);
        setAuthState('in');
      } catch (err) {
        if (cancelled) return;
        if (err.status === 401) {
          setAuthState('out');
        } else {
          setAuthState('out');
          setLoginNotice(err.message || 'The admin service is unavailable.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrate]);

  useEffect(() => {
    const onPopState = () => {
      const route = routeFromPath(window.location.pathname);
      if (route) {
        setRouteId(route.id);
      } else if (authState === 'in') {
        history.replaceState({}, '', '/admin');
        setRouteId('overview');
      } else {
        setRouteId('overview');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [authState]);

  useEffect(() => {
    const title = authState === 'in' ? `${currentRoute.label} · Genisys Admin` : 'Admin · Genisys';
    document.title = title;
  }, [authState, currentRoute.label]);

  useEffect(() => {
    if (!routeFromPath(window.location.pathname)) history.replaceState({}, '', '/admin');
  }, []);

  const dirty = useMemo(() => {
    if (!saved || !draft) return { events: false, members: false, projects: false };
    return {
      events: JSON.stringify(draft.events) !== JSON.stringify(saved.events),
      members: JSON.stringify(draft.members) !== JSON.stringify(saved.members),
      projects: JSON.stringify(draft.projects) !== JSON.stringify(saved.projects),
    };
  }, [saved, draft]);
  const hasDirty = dirty.events || dirty.members || dirty.projects;

  useEffect(() => {
    if (!hasDirty) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasDirty]);

  const login = async (username, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    try {
      await loadContentAndEnter(data.user);
    } catch (err) {
      if (err.status === 401) handleAuthExpired();
      throw err;
    }
  };

  const logout = async () => {
    if (hasDirty && !window.confirm('You have unsaved changes. Sign out and discard them?')) return;
    try {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'admin' },
      });
    } catch {
      // The local session is cleared even if the server session already expired.
    }
    handleAuthExpired('You have been signed out.');
  };

  const navigate = (nextRouteId) => {
    const route = ROUTES.find((item) => item.id === nextRouteId);
    if (!route) return;
    if (window.location.pathname !== route.path) history.pushState({}, '', route.path);
    setRouteId(route.id);
    setPageError(null);
    window.clearTimeout(toastTimer.current);
    setToast(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const onNavClick = (event, route) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    navigate(route.id);
  };

  const updateItem = (resource, key, updater) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [resource]: prev[resource].map((item) => {
          if (item._key !== key) return item;
          const patch = typeof updater === 'function' ? updater(item) : updater;
          return { ...item, ...patch };
        }),
      };
    });
  };

  const addItem = (resource) => {
    const key = makeKey();
    const nextItem = { ...NEW_ITEMS[resource](), _key: key };
    setDraft((prev) => ({ ...prev, [resource]: [...prev[resource], nextItem] }));
    setSelected((prev) => ({ ...prev, [resource]: key }));
    setPageError(null);
  };

  const deleteItem = async (resource, key) => {
    if (savingResource) return;
    const items = draft[resource];
    const index = items.findIndex((item) => item._key === key);
    if (index === -1) return;
    const item = items[index];
    const meta = RESOURCE_META[resource];
    const label = item.title || item.name || meta.singular;
    if (!window.confirm(`Delete "${label}"? It will be removed from the website immediately.`)) return;

    const remaining = items.filter((entry) => entry._key !== key);
    const fallbackKey = remaining[Math.min(index, remaining.length - 1)]?._key || null;
    const previousSelected = selected[resource];

    setSavingResource(resource);
    setPageError(null);
    setDraft((prev) => ({ ...prev, [resource]: remaining }));
    setSelected((prev) => (prev[resource] === key ? { ...prev, [resource]: fallbackKey } : prev));

    try {
      const data = await apiRequest(`/api/content/${resource}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'admin',
        },
        body: JSON.stringify({ items: stripKeys(remaining) }),
      });

      const existingKeys = remaining.map((entry) => entry._key);
      const canonical = (Array.isArray(data[resource]) ? data[resource] : []).map((entry, canonicalIndex) => ({
        ...clone(entry),
        _key: existingKeys[canonicalIndex] || makeKey(),
      }));

      setSaved((prev) => ({ ...prev, [resource]: cloneItems(canonical) }));
      setDraft((prev) => ({ ...prev, [resource]: cloneItems(canonical) }));
      setSelected((prev) => ({
        ...prev,
        [resource]: canonical.some((entry) => entry._key === prev[resource])
          ? prev[resource]
          : canonical[0]?._key || null,
      }));
      setUpdatedAt(data.updatedAt || new Date().toISOString());
      showToast(`${meta.singular.charAt(0).toUpperCase()}${meta.singular.slice(1)} deleted. The public website is now up to date.`, 'success');
    } catch (err) {
      if (err.status === 401) {
        handleAuthExpired();
        return;
      }
      setDraft((prev) => ({ ...prev, [resource]: items }));
      setSelected((prev) => ({ ...prev, [resource]: previousSelected }));
      setPageError({ resource, message: err.message || `Could not delete ${meta.singular}.` });
    } finally {
      setSavingResource(null);
    }
  };

  const moveItem = (resource, key, direction) => {
    setDraft((prev) => {
      const items = [...prev[resource]];
      const index = items.findIndex((item) => item._key === key);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= items.length) return prev;
      [items[index], items[target]] = [items[target], items[index]];
      return { ...prev, [resource]: items };
    });
    setPageError(null);
  };

  const discardResource = (resource) => {
    const meta = RESOURCE_META[resource];
    if (!dirty[resource]) return;
    if (!window.confirm(`Discard unsaved changes to ${meta.label}?`)) return;
    const resetItems = cloneEditorState(saved)[resource];
    setDraft((prev) => ({ ...prev, [resource]: resetItems }));
    setSelected((prev) => ({
      ...prev,
      [resource]: resetItems.some((item) => item._key === prev[resource])
        ? prev[resource]
        : resetItems[0]?._key || null,
    }));
    setPageError(null);
    showToast(`${meta.label} changes discarded.`, 'info');
  };

  const saveResource = async (resource) => {
    if (!dirty[resource] || savingResource) return;
    const meta = RESOURCE_META[resource];
    setSavingResource(resource);
    setPageError(null);
    try {
      const data = await apiRequest(`/api/content/${resource}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'admin',
        },
        body: JSON.stringify({ items: stripKeys(draft[resource]) }),
      });

      const existingKeys = draft[resource].map((item) => item._key);
      const canonical = (Array.isArray(data[resource]) ? data[resource] : []).map((item, index) => ({
        ...clone(item),
        _key: existingKeys[index] || makeKey(),
      }));
      const forSaved = cloneItems(canonical);

      setSaved((prev) => ({ ...prev, [resource]: forSaved }));
      setDraft((prev) => ({ ...prev, [resource]: cloneItems(canonical) }));
      setSelected((prev) => ({
        ...prev,
        [resource]: canonical.some((item) => item._key === prev[resource])
          ? prev[resource]
          : canonical[0]?._key || null,
      }));
      setUpdatedAt(data.updatedAt || new Date().toISOString());
      showToast(`${meta.label} saved. The public website is now up to date.`, 'success');
    } catch (err) {
      if (err.status === 401) {
        handleAuthExpired();
        return;
      }
      setPageError({ resource, message: err.message || 'Could not save changes.' });
    } finally {
      setSavingResource(null);
    }
  };

  if (authState === 'checking') {
    return (
      <div className="adm-boot">
        <div className="adm-boot__spinner" aria-hidden="true" />
        <p>Checking admin session...</p>
      </div>
    );
  }

  if (authState === 'out') {
    return (
      <>
        <LoginScreen
          onLogin={login}
          notice={loginNotice}
          onDismissNotice={() => setLoginNotice('')}
        />
        {toast ? <div className={`adm-toast adm-toast--${toast.type} is-visible`} role="status">{toast.message}</div> : null}
      </>
    );
  }

  if (!saved || !draft) {
    return (
      <div className="adm-boot">
        <div className="adm-boot__spinner" aria-hidden="true" />
        <p>Loading website content...</p>
      </div>
    );
  }

  const renderResourcePage = (resource) => {
    const meta = RESOURCE_META[resource];
    const items = draft[resource];
    const selectedKey = selected[resource];
    const selectedItem = items.find((item) => item._key === selectedKey) || null;

    const getItemText = (item) => {
      if (resource === 'events') {
        return {
          title: item.title,
          subtitle: [item.date, item.venue].filter(Boolean).join(' · ') || 'Date and venue not set',
        };
      }
      if (resource === 'members') {
        return {
          title: item.name,
          subtitle: [item.position, item.year].filter(Boolean).join(' · '),
        };
      }
      return {
        title: item.title,
        subtitle: [item.tag, item.period].filter(Boolean).join(' · '),
      };
    };

    const getThumb = (item) => {
      if (resource === 'events') return item.image || '';
      if (resource === 'members') return item.image || '';
      return '';
    };

    return (
      <ResourceEditorLayout
        meta={meta}
        items={items}
        selectedKey={selectedKey}
        onSelect={(key) => {
          setSelected((prev) => ({ ...prev, [resource]: key }));
          setPageError(null);
        }}
        onAdd={() => addItem(resource)}
        onDelete={(key) => deleteItem(resource, key)}
        onMove={(key, direction) => moveItem(resource, key, direction)}
        getItemText={getItemText}
        getThumb={getThumb}
        dirty={dirty[resource]}
        saving={savingResource === resource}
        error={pageError?.resource === resource ? pageError.message : ''}
        onSave={() => saveResource(resource)}
        onDiscard={() => discardResource(resource)}
      >
        {selectedItem ? (
          <>
            {resource === 'events' ? (
              <EventEditorForm
                item={selectedItem}
                onChange={(patch) => updateItem(resource, selectedItem._key, patch)}
                onAuthExpired={handleAuthExpired}
                notify={showToast}
              />
            ) : null}
            {resource === 'members' ? (
              <MemberEditorForm
                item={selectedItem}
                onChange={(patch) => updateItem(resource, selectedItem._key, patch)}
                onAuthExpired={handleAuthExpired}
                notify={showToast}
              />
            ) : null}
            {resource === 'projects' ? (
              <AchievementEditorForm
                item={selectedItem}
                onChange={(patch) => updateItem(resource, selectedItem._key, patch)}
              />
            ) : null}
          </>
        ) : (
          <div className="adm-empty-editor">
            <span className="adm-empty-icon"><Icon name={meta.icon} size={24} /></span>
            <h2 className="adm-panel__title">Nothing selected</h2>
            <p>Select a {meta.singular} from the list to edit it, or add a new one.</p>
            <button type="button" className="adm-btn adm-btn--primary adm-btn--small" onClick={() => addItem(resource)}>
              <Icon name="plus" size={15} />
              Add {meta.singular}
            </button>
          </div>
        )}
      </ResourceEditorLayout>
    );
  };

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <a className="adm-brand" href="/" aria-label="Genisys home">
          <img src="/images/branding/genisys-mark.png" alt="" width="38" height="38" />
          <span>
            <strong>GENISYS</strong>
            <small>Admin Console</small>
          </span>
        </a>

        <nav className="adm-nav" aria-label="Admin sections">
          {ROUTES.map((route) => {
            const active = currentRoute.id === route.id;
            return (
              <a
                key={route.id}
                href={route.path}
                className={`adm-nav__item${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={(event) => onNavClick(event, route)}
              >
                <Icon name={route.icon} size={18} />
                <span>{route.label}</span>
                {route.id !== 'overview' && dirty[route.id] ? <i className="adm-nav__dot" aria-label="Unsaved changes" /> : null}
              </a>
            );
          })}
        </nav>

        <div className="adm-sidebar__foot">
          <a className="adm-side-link" href="/" target="_blank" rel="noopener noreferrer">
            <Icon name="external" size={16} />
            <span>View website</span>
          </a>
          <button type="button" className="adm-side-link adm-side-link--button" onClick={logout}>
            <Icon name="logout" size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar__title">
            <span className="adm-topbar__crumb">Admin</span>
            <span className="adm-topbar__slash">/</span>
            <strong>{currentRoute.label}</strong>
          </div>
          <div className="adm-topbar__user">
            <span className="adm-avatar" aria-hidden="true">{String(user?.username || 'A').slice(0, 1).toUpperCase()}</span>
            <span className="adm-topbar__user-text">
              <strong>{user?.username || 'admin'}</strong>
              <small>Administrator</small>
            </span>
          </div>
        </header>

        <main className="adm-content">
          {currentRoute.id === 'overview' ? (
            <OverviewPage
              saved={saved}
              draft={draft}
              updatedAt={updatedAt}
              dirty={dirty}
              onNavigate={(id) => navigate(id)}
            />
          ) : null}
          {currentRoute.id === 'events' ? renderResourcePage('events') : null}
          {currentRoute.id === 'members' ? renderResourcePage('members') : null}
          {currentRoute.id === 'achievements' ? renderResourcePage('projects') : null}
        </main>
      </div>

      {toast ? (
        <div className={`adm-toast adm-toast--${toast.type} is-visible`} role="status">
          <Icon name={toast.type === 'error' ? 'alert' : toast.type === 'info' ? 'refresh' : 'check'} size={16} />
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  );
}

export default AdminApp;
