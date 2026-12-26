# GENISYS - SUIIT Web & Coding Society

Official website for **GENISYS**, the Web and Coding Society of **Sambalpur University Institute of Information Technology (SUIIT)**, celebrating **16 years (2011-2027)** of building together.

The site is a lightweight Vite single-page application. A vanilla JavaScript shell handles routing and page templates, while React 19 islands mount the interactive visuals (navigation, 3D artwork canvas, team cards, event modals, gallery, and footer). Three.js powers the WebGL scenes.

---

## Tech Stack

- **Build tool / dev server**: [Vite](https://vite.dev/) (`^7.2.2`)
- **UI islands**: [React](https://react.dev/) 19 + `react-dom/client`
- **3D / WebGL**: [Three.js](https://threejs.org/) (`^0.181.0`)
- **Icons**: `@hugeicons/react` + `@hugeicons/core-free-icons`
- **Styling**: custom CSS (CSS variables in `src/styles.css`) plus a pre-compiled base/utility stylesheet (`public/site.css`)
- **Routing**: small History API router in `src/main.js`
- **Fonts**: self-hosted `Clash Display`, `Geist Mono`, `Unbounded`, `Silkscreen`, and `Orbitron` in `public/fonts/`

No Tailwind build step, backend, database, or environment variables are required.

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

Serves `dist/` locally at `http://127.0.0.1:4173`.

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
- Names, years, portraits, LinkedIn slugs, and WhatsApp numbers in `MEMBERS` (`src/data/site.js`) are placeholders - replace them with real team details before launch.

### Achievements (`/achievements`)

- `CardSwap` renders project/achievement cards with responsive sizing, autoplay, drag, hover spread, and reduced-motion support.
- Content comes from `PROJECTS` in `src/data/site.js`.

### Events (`/events` and `/events/:slug`)

- Event cards and modal content are rendered by `ModalCards`.
- Full recaps live in `src/data/eventDescriptions.js` as markdown and are converted to HTML by the renderer in `src/main.js`. Links, bold/italic text, inline code, headings, lists, blockquotes, and rules are supported.
- `ModalCardsMount.jsx` converts the trusted markdown HTML into React nodes; page headings outside cards/modals/prose get the `TechText` effect, while headings inside cards, modals, and prose stay plain.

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
| Deep background / preloader / fog | `#0B132B` | `rgb(11, 19, 43)` |
| Surface / cards / navigation | `#1C2541` | `rgb(28, 37, 65)` |
| Secondary / borders | `#3A506B` | `rgb(58, 80, 107)` |
| Primary accent / highlights / buttons | `#5BC0BE` | `rgb(91, 192, 190)` |

---

## Project Structure

```text
genisys/
|-- index.html                    # App entry HTML, meta tags, asset preloads, pre-paint preloader shell
|-- package.json                  # Scripts and dependencies
|-- package-lock.json             # Locked dependency versions
|-- vite.config.js                # Vite base path, ports, JSX transform, build target
|-- .gitignore                    # Ignores node_modules, dist, env files, logs, OS files
|-- README.md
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
        |-- site.js               # Nav, socials, events, projects, members, stats, verticals, timeline, titles
        |-- artworks.js           # Maps artworks-manifest.json to { url, width, height }
        |-- artworks-manifest.json # Single source of truth for all 50 artwork filenames and dimensions
        |-- eventDescriptions.js  # Markdown recaps for event detail pages and event modals
        `-- anniversarySparks.js  # Static decorative spark markup for anniversary cards
```

Generated directories `node_modules/` and `dist/` are not tracked.

---

## Updating Content

### Events and links

Edit `src/data/site.js`:

- `SOCIALS` - GitHub, LinkedIn, Instagram, and email links
- `EVENTS` - event cards, dates, venues, poster paths in `public/images/events/`, and metadata
- `PROJECTS` - cards shown on `/achievements`
- `MEMBERS` - team cards (2 Leads, 4 Coordinators, 6 Members)
- `STATS`, `VERTICALS`, `TIMELINE`, `CONTRIBUTORS`, and `PAGE_TITLES`

Edit `src/data/eventDescriptions.js` for the markdown body of each event recap. The card links in `EVENTS` must match the route slugs (`/events/:slug`).

### Artworks

1. Add or replace images in `public/artworks/` (current files are `artwork-01.jpeg` through `artwork-50.jpeg`).
2. Update `src/data/artworks-manifest.json` with each `filename`, `width`, and `height`.
3. Run `npm run build`. `src/data/artworks.js` derives image URLs from the manifest automatically.

### Team

Replace names, years, role values (`Lead`, `Coordinator`, or `Member`), SVG portraits in `public/images/members/`, and social URLs in `MEMBERS` inside `src/data/site.js`. The member grid layout is handled by `src/mounts/MembersMount.jsx`.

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

- No API keys, tokens, passwords, or private keys are stored in this repository, and no `.env` file is needed.
- `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `*.local`, logs, `node_modules/`, `dist/`, and OS files.
- The unused React Bits/shadcn registry configuration and its license-key placeholder were removed. All components are local source files.
- Event descriptions are static, trusted markdown. The markdown renderer escapes text and sanitizes links to `http(s)` URLs before inserting HTML; modal content receives the trusted rendered markup.
- External links use `target="_blank"` with `rel="noopener noreferrer"`, and the contact form opens Gmail through a temporary `target="_blank"` anchor with `rel="noopener noreferrer"`.
- There is no backend, analytics, tracking script, or user-data storage in this project. The contact form only composes a Gmail message in the visitor's browser.
- Run `npm audit` after dependency changes. The current dependency tree has no known vulnerabilities at the time of this cleanup.

---

## Build & Deployment

```bash
npm run build
npm run preview
```

Deploy the generated `dist/` folder to any static host. Configure a rewrite/fallback of unknown paths to `/index.html` so History API routes such as `/events/hackverse-2-0-2026`, `/members`, and `/gallery` resolve on direct load and refresh. Ensure long-lived caching for hashed files in `dist/assets/` and normal caching/revalidation for `index.html`.

---

*Built by Bibhuprasad for GENISYS, SUIIT.*
