# GENISYS - SUIIT Web & Coding Society

Official website for **GENISYS**, the Web and Coding Society of **Sambalpur University Institute of Information Technology (SUIIT)**, celebrating **16 years (2011-2027)** of building together.

The site is a lightweight Vite single-page application. A vanilla JavaScript shell handles routing and page templates, while React 19 islands mount the interactive visuals (navigation, 3D artwork canvas, team cards, event modals, gallery, and footer). Three.js powers the WebGL scenes. A small Node.js server (built-ins only) provides the authenticated `/admin` panel, content persistence, and image uploads.

---

## Tech Stack

- **Build tool / dev server**: [Vite](https://vite.dev/) (`^7.2.2`)
- **UI islands**: [React](https://react.dev/) 19 + `react-dom/client`
- **3D / WebGL**: [Three.js](https://threejs.org/) (`^0.181.0`)
- **Icons**: `@hugeicons/react` + `@hugeicons/core-free-icons`
- **Styling**: custom CSS (CSS variables in `src/styles.css`) plus a pre-compiled base/utility stylesheet (`public/site.css`)
- **Routing**: small History API router in `src/main.js`
- **Admin backend**: Node.js HTTP server using built-in modules only (`server/`), JSON file storage, no database
- **Fonts**: self-hosted `Clash Display`, `Geist Mono`, `Unbounded`, `Silkscreen`, and `Orbitron` in `public/fonts/`

No Tailwind build step or database is required. Optional `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `PORT`, `HOST`, and `GENISYS_DATA_DIR` environment variables configure the admin server (see `.env.example`).

---

## Getting Started

### Prerequisites

- Node.js 18+ (Node 20+ recommended)
- npm

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

Runs the Vite dev server at `http://127.0.0.1:5173`.

### Production build

```bash
npm run build
```

Outputs the production bundle to `dist/`.

### Preview the build

```bash
npm run preview
```

Serves `dist/` locally at `http://127.0.0.1:4173`, with the admin API mounted on the same port.

### Production server (site + admin)

```bash
npm run build
npm start
```

Serves `dist/` and the admin API together at `http://localhost:4173` (configurable with `PORT` and `HOST`). `npm run dev` and `npm run preview` also mount the admin API through a Vite plugin, so the admin panel works in all three modes.

### Admin panel setup

1. Copy `.env.example` to `.env` and set a strong `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
2. Start the site (`npm run dev`, `npm run preview`, or `npm start`) and open `/admin`.
3. Sign in to edit Events, Members, and Achievements, then select **Save changes** for that section.

Without a `.env` file the development fallback credentials are `admin` / `Genisys@2026`. Replace them before exposing the site publicly. Content is saved to `data/content.json` and uploaded images to `data/uploads/` (both ignored by git); if no saved content exists, the app serves the bundled defaults from `src/data/site.js`.

---

## Routes

| Route | Page | Highlights |
| :--- | :--- | :--- |
| `/` | Home | Preloader, scroll-driven 3D hero, interactive canvas explore mode, recent-event cards, orbital footer |
| `/about` | About | Stats, mission, six technical verticals, 16-year timeline |
| `/members` | Team | `ReflectiveCard` grid: 2 Leads, 4 Coordinators, and 6 Members |
| `/achievements` | Achievements | Draggable/autoplaying `CardSwap` project stack |
| `/events` | Events | `ModalCards` event grid with full detail previews and share links |
| `/events/:slug` | Event detail | Standalone recap page rendered from markdown descriptions |
| `/gallery` | Gallery | 50-artwork 3D `InfiniteGallery` over an interactive `ShapeGrid` background |
| `/contact` | Contact | Gmail-compose contact form, social links, campus address |
| `/leaderboard` | Redirect | Redirects to `/achievements` |
| `/admin` | Admin sign in / overview | Credential-protected console for managing site content |
| `/admin/events` | Admin events | Add, edit, reorder, and delete event cards and recaps |
| `/admin/members` | Admin members | Add, edit, reorder, and delete team members |
| `/admin/achievements` | Admin achievements | Add, edit, reorder, and delete achievement cards |
| any other path | 404 | In-app not-found page |

The router updates `document.title` per route and supports browser back/forward navigation. Static hosts must serve `index.html` for unknown paths (SPA fallback) so deep links work.

---

## Features

### Preloader

- `index.html` contains the pre-paint preloader shell with the Genisys 16-year mark and progress bar.
- `src/main.js` mounts the `SplitFlapText` React island for the animated **GENISYS** wordmark.
- Timing is controlled by `PRELOADER_MIN_MS` (`4300` ms) and `PRELOADER_MAX_MS` (`8000` ms) in `src/main.js`. The preloader normally waits for the Three.js canvas's first frame, with a hard maximum so it can never block the page.
- With `prefers-reduced-motion: reduce`, the first-frame wait is skipped (the minimum display time still applies).

### Home / Hero

- The hero lives inside a `320svh` sticky scroll wrapper (`#cc-hero-scroll`).
- Scrolling fades the hero overlay and drives `InfiniteCanvas.setScrollProgress()` through the artwork tunnel.
- The **Scroll to explore** pill enters free canvas explore mode: drag to pan, `WASD` to move, `Q`/`E` for up/down, scroll to zoom, and `Esc` (or the Exit button) to leave.
- The **Skip** button scrolls directly to the recent-events section.
- Recent events mount as `ModalCards` with event metadata, markdown recaps, share buttons, and links to full event pages.

### Team (`/members`)

- Uses locally bundled `ReflectiveCard` cards with generated SVG placeholder portraits and role badges.
- Hierarchy is grouped in `src/mounts/MembersMount.jsx`: first row is Leads, followed by Coordinators and Members.
- Each card links to LinkedIn and WhatsApp in a new tab (`rel="noopener noreferrer"`).
- Edit names, years, positions, portraits, and social links from `/admin/members` (or change the bundled defaults in `MEMBERS` inside `src/data/site.js`).

### Achievements (`/achievements`)

- `CardSwap` renders project/achievement cards with responsive sizing, autoplay, drag, hover spread, and reduced-motion support.
- Content is loaded from the admin content API and falls back to bundled defaults in `PROJECTS` in `src/data/site.js`.

### Events (`/events` and `/events/:slug`)

- Event cards and modal content are rendered by `ModalCards` from data loaded via `/api/content` (defaults in `src/data/site.js` and `src/data/eventDescriptions.js`).
- Full recaps are stored as markdown per event (editable in `/admin/events`) and converted to HTML by the renderer in `src/main.js`. Links, bold/italic text, inline code, headings, lists, blockquotes, and rules are supported.
- `ModalCardsMount.jsx` converts the trusted markdown HTML into React nodes; page headings outside cards/modals/prose get the `TechText` effect, while headings inside cards, modals, and prose stay plain.

### Admin panel (`/admin`)

- Loaded as a separate React bundle only for `/admin` and nested admin paths; the public site bundle is untouched.
- Requires a valid admin session cookie issued by the Node server. Sessions expire after 8 hours and are stored in memory (a server restart signs everyone out).
- Edit Events, Members, and Achievements with add, reorder, delete, drag-free list controls, validation, discard, and section-level save. Deleting an item is saved to the server immediately; adding or editing items is published with **Save changes**.
- Event date and time fields include native calendar and clock selectors that auto-fill the short card labels and full detail-page labels; labels remain editable for custom text.
- Image uploads accept PNG, JPEG, WEBP, and GIF files up to 6 MB and are served from `/uploads/*`.
- Saving a section writes `data/content.json` atomically; public pages pick up the new content on the next load.

### Gallery (`/gallery`)

- `InfiniteGallery` renders all artworks from `src/data/artworks.js` in a Three.js field with fog, drift, drag/swipe pan, wheel/pinch zoom, click-to-focus, keyboard controls, and responsive DPR handling.
- The component implements the documented React Bits Pro prop surface locally, so no registry license key or remote component install is needed.
- `ShapeGrid` provides the interactive background behind the gallery; `InfiniteGallery` opens the clicked artwork in focus mode.
- The gallery respects `prefers-reduced-motion` and disposes WebGL resources on unmount.

### Contact (`/contact`)

- The form validates name, email, and message, then opens Gmail compose in a new tab with the recipient, subject, and body pre-filled.
- A hidden honeypot field is included. There is no server-side submission endpoint; the visitor sends the email from their own Gmail account.
- The success status reminds visitors to allow pop-ups or email `genisys.codingclub@suiit.ac.in` directly if no Gmail tab opened; the club email is always visible on the page as a fallback.

### Motion & accessibility

- Scroll progress rail, back-to-top button, reveal-on-scroll sections, typed command labels, and route fade animations are initialized from `src/core/animations.js`.
- `prefers-reduced-motion` disables/shortens animations across CSS and JS components.
- Interactive controls include labels, `aria-*` attributes, keyboard handling, and visible focus styles.

---

## Color Palette

Defined in `src/styles.css` and overriding tokens in `public/site.css`:

| Role | Hex | RGB |
| :--- | :--- | :--- |
| Deep background / sidebar / topbar | `#17153B` | `rgb(23, 21, 59)` |
| Surface / cards / panels | `#2E236C` | `rgb(46, 35, 108)` |
| Secondary / borders / accents | `#433D8B` | `rgb(67, 61, 139)` |
| Primary accent / highlights / buttons | `#C8ACD6` | `rgb(200, 172, 214)` |

The admin console in `src/admin/admin.css` reuses the same palette and derives a darker base (`#100E2F`) for its shell while keeping semantic success, warning, and error colors distinct.

---

## Project Structure

```text
genisys/
|-- index.html                    # App entry HTML, meta tags, asset preloads, pre-paint preloader shell
|-- package.json                  # Scripts and dependencies
|-- package-lock.json             # Locked dependency versions
|-- vite.config.js                # Vite base path, ports, JSX transform, build target, admin API plugin
|-- .env.example                  # Admin credential / server configuration template
|-- .gitignore                    # Ignores node_modules, dist, env files, runtime data, logs, OS files
|-- README.md
|
|-- server/
|   |-- index.js                  # Production static server (dist/) + API mounting + .env loader
|   |-- api.js                    # Auth, content CRUD, image uploads, upload serving
|   `-- contentStore.js           # Validation, slugging, default seeding, atomic content.json writes
|
|-- public/                       # Copied verbatim to dist/
|   |-- site.css                  # Pre-compiled base/utility stylesheet and Clash Display @font-face
|   |-- artworks/                 # 50 gallery/canvas artworks
|   |   |-- artwork-01.jpeg ... artwork-50.jpeg
|   |-- fonts/                    # Self-hosted fonts
|   |   |-- clash-display-variable.ttf
|   |   |-- geist-mono-latin.woff2
|   |   |-- orbitron-latin.woff2
|   |   |-- silkscreen-400-latin.woff2
|   |   |-- silkscreen-700-latin.woff2
|   |   `-- unbounded-latin.woff2
|   `-- images/
|       |-- branding/             # genisys-favicon.png, genisys-hero.png, genisys-mark.png, suiit-logo.png
|       |-- events/               # ftbi.webp, hackverse-2-0.webp, tech-parliament.webp (optimized posters)
|       `-- members/              # 12 generated SVG placeholder portraits
|
`-- src/
    |-- main.js                   # App shell, router, page templates, markdown renderer, preloader, hero/explore logic
    |-- styles.css                # Theme tokens, local @font-face rules, layout and component custom styles
    |-- admin/
    |   |-- AdminApp.jsx          # Admin login, overview, and Events/Members/Achievements editors
    |   |-- admin.css             # Admin console styles (site palette, responsive layout)
    |   `-- mountAdmin.jsx        # React root mount for /admin
    |-- components/               # React components and their CSS
    |   |-- CardSwap.jsx / .css
    |   |-- GooeyNav.jsx / .css
    |   |-- InfiniteGallery.jsx / .css
    |   |-- ModalCards.jsx / .css
    |   |-- OrbitalType.jsx / .css
    |   |-- ReflectiveCard.jsx / .css
    |   |-- ShapeGrid.jsx / .css
    |   |-- SplitFlapText.jsx / .css
    |   `-- TechText.jsx / .css
    |-- mounts/                   # Thin createRoot wrappers that mount React islands into the vanilla shell
    |   |-- CardSwapMount.jsx
    |   |-- GooeyNavMount.jsx
    |   |-- InfiniteGalleryMount.jsx
    |   |-- MembersMount.jsx
    |   |-- ModalCardsMount.jsx
    |   |-- OrbitalTypeMount.jsx
    |   |-- ShapeGridMount.jsx
    |   |-- SplitFlapTextMount.jsx
    |   `-- TechTextMount.jsx
    |-- core/
    |   |-- animations.js         # Scroll rail, back-to-top, reveal observers, typed labels, route animations
    |   `-- scene.js              # InfiniteCanvas Three.js artwork tunnel, shaders, drift/scroll/explore controls
    `-- data/
        |-- content.js            # Runtime content loader (/api/content) with bundled defaults fallback
        |-- site.js               # Nav, socials, events, projects, members, stats, verticals, timeline, titles
        |-- artworks.js           # Maps artworks-manifest.json to { url, width, height }
        |-- artworks-manifest.json # Single source of truth for all 50 artwork filenames and dimensions
        |-- eventDescriptions.js  # Bundled default markdown recaps for event pages and modals
        `-- anniversarySparks.js  # Static decorative spark markup for anniversary cards
```

Generated directories `node_modules/`, `dist/`, and runtime `data/` (`content.json` + uploads) are not tracked.

---

## Updating Content

### Admin panel (recommended)

Open `/admin` and sign in, then edit:

- **Events** - title, slug, short card date/time/venue, detail-page metadata, poster image, anniversary badge, and markdown recap.
- **Members** - name, position, year, portrait, LinkedIn URL, and WhatsApp URL. The first two people with a position starting with `Lead` are featured in the large top row.
- **Achievements** - title, tag, period, highlight/stat, and description.

Changes are saved per section into `data/content.json` (override the location with `GENISYS_DATA_DIR`) and appear on the public site the next time a page loads. Uploaded images are stored in `data/uploads/` and served from `/uploads/*`. To reset all content to the bundled defaults, stop the server and delete `data/content.json` (uploaded images can be removed from `data/uploads/`).

### Bundled defaults and static content

Edit `src/data/site.js` to change the fallback content used when `data/content.json` does not exist:

- `SOCIALS` - GitHub, LinkedIn, Instagram, and email links
- `EVENTS` - default event cards, dates, venues, poster paths in `public/images/events/`, and metadata
- `PROJECTS` - default cards shown on `/achievements`
- `MEMBERS` - default team cards
- `STATS`, `VERTICALS`, `TIMELINE`, `CONTRIBUTORS`, and `PAGE_TITLES`

Bundled markdown recaps live in `src/data/eventDescriptions.js`; once an event is saved from the admin panel, its recap comes from `data/content.json`. The card links in `EVENTS` must match the route slugs (`/events/:slug`).

### Artworks

1. Add or replace images in `public/artworks/` (current files are `artwork-01.jpeg` through `artwork-50.jpeg`).
2. Update `src/data/artworks-manifest.json` with each `filename`, `width`, and `height`.
3. Run `npm run build`. `src/data/artworks.js` derives image URLs from the manifest automatically.

### Team

Edit members from `/admin/members`, or change the bundled defaults in `MEMBERS` inside `src/data/site.js`. Positions (`Lead`, `Coordinator`, or `Member`) determine the hierarchy rendered by `src/mounts/MembersMount.jsx`; portraits can be uploaded from the admin panel or placed in `public/images/members/`.

### Branding and fonts

- Branding images: `public/images/branding/` (`genisys-mark.png` for header/mobile logo, `genisys-hero.png` for hero/preloader, `genisys-favicon.png` for the site icon, `suiit-logo.png` for the SUIIT crest).
- Fonts: add files to `public/fonts/` and update the `@font-face` declarations in `src/styles.css` and `public/site.css` (only `Clash Display` remains in `public/site.css`; the other faces are declared in `src/styles.css`).

---

## Contact & Socials

- **Email**: [genisys.codingclub@suiit.ac.in](mailto:genisys.codingclub@suiit.ac.in)
- **Instagram**: [instagram.com/genisys_suiit](https://www.instagram.com/genisys_suiit/)
- **LinkedIn**: [linkedin.com/company/genisys-suiit](https://www.linkedin.com/company/genisys-suiit/)
- **GitHub**: [github.com/genisys-suiit](https://github.com/genisys-suiit)
- **Location**: Sambalpur University Institute of Information Technology, Burla, Sambalpur, Odisha

Email links and the contact form open Gmail compose with the visitor's own account, so the visitor sends the message directly from their inbox.

---

## Security & Privacy Notes

- No API keys, tokens, passwords, or private keys are committed to this repository. `.env` is optional for local development and required for a secure production deployment (see `.env.example`).
- `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `*.local`, logs, `node_modules/`, `dist/`, runtime `data/`, and OS files.
- Admin credentials are read from `ADMIN_USERNAME` / `ADMIN_PASSWORD` (defaults `admin` / `Genisys@2026`), compared with timing-safe hashing, and exchanged for an `HttpOnly`, `SameSite=Strict` session cookie (with `Secure` added behind HTTPS). Sessions expire after 8 hours and live in server memory.
- Failed sign-ins are rate-limited per client address (8 attempts per 10 minutes). All admin mutations and uploads require both a valid session and the `X-Requested-With: admin` header.
- Uploads are limited to 6 MB, checked against the declared MIME type, and verified by magic bytes (PNG, JPEG, WEBP, GIF) before being stored under a random filename.
- The markdown renderer escapes text and sanitizes links to `http(s)` URLs before inserting HTML; modal content receives the trusted rendered markup.
- External links use `target="_blank"` with `rel="noopener noreferrer"`, and the contact form opens Gmail through a temporary `target="_blank"` anchor with `rel="noopener noreferrer"`.
- The public site has no analytics, tracking scripts, or visitor accounts. The contact form only composes a Gmail message in the visitor's browser.
- Run `npm audit` after dependency changes. The current dependency tree has no known vulnerabilities at the time of this cleanup.

---

## Build & Deployment

```bash
npm run build
npm start
```

`npm start` runs `server/index.js`, which serves `dist/` with SPA fallback, mounts the admin API, and serves uploaded images. Configure the server with environment variables (or a `.env` file):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `ADMIN_USERNAME` | `admin` | Admin sign-in username |
| `ADMIN_PASSWORD` | `Genisys@2026` | Admin sign-in password (change before deploying) |
| `PORT` | `4173` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `GENISYS_DATA_DIR` | `./data` | Directory for `content.json` and `uploads/` |

Requires a Node.js host with a writable data directory and persistent disk (or mounted volume) so saved content and uploads survive restarts and redeploys. Put the server behind an HTTPS reverse proxy (for example nginx or Caddy) so the session cookie is sent with `Secure`; set `X-Forwarded-Proto: https` from the proxy. Configure the proxy to pass `/api/*` and `/uploads/*` through to the Node server untouched.

`npm run preview` serves the built site with the admin API on `http://127.0.0.1:4173` for local verification. A plain static host can serve the public pages, but `/admin` requires the Node backend (`npm start` or an equivalent deployment) because authentication and content saving happen on the server.

Ensure long-lived caching for hashed files in `dist/assets/` and normal caching/revalidation for `index.html`.

---

*Built by Bibhuprasad for GENISYS, SUIIT.*
