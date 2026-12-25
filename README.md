# GENISYS — SUIIT Web & Coding Society Website

Official website for **GENISYS**, the Web and Coding Society of **Sambalpur University Institute of Information Technology (SUIIT)**, celebrating **16 years (2011–2027)** of building together.

Built as a lightweight single-page application using **Vite** and **Three.js**, featuring an interactive 3D infinite artwork canvas, mandatory scroll-driven hero exploration, themed preloader, and dedicated subpages for events, team, gallery, and contact.

---

## Tech Stack

- **Bundler / Dev Server**: [Vite](https://vite.dev/) (`^7.2.2`)
- **3D WebGL Canvas**: [Three.js](https://threejs.org/) (`^0.181.0`)
- **Nav Bar**: [React](https://react.dev/) + React Bits `GooeyNav` component (mounted as an island inside the vanilla JS shell)
- **Achievements Projects**: React Bits `CardSwap` component with `@hugeicons/react` + `@hugeicons/core-free-icons`
- **Infinite Gallery**: Three.js 3D image field (`src/InfiniteGallery.jsx`), API-compatible with the React Bits Pro Infinite Gallery and mounted as a React island on `/gallery`
- **Styling**: Custom CSS variables (`src/styles.css`) + pre-compiled utility stylesheet (`public/site.css`)
- **Routing**: Lightweight client-side History API router in `src/main.js`
- **Fonts**: Self-hosted local fonts (`Clash Display`, `Geist Mono`, `Unbounded`, `Silkscreen`, `Orbitron`)

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Runs the Vite dev server at `http://127.0.0.1:5173`.

### Production Build
```bash
npm run build
```
Outputs the production bundle to `dist/`.

### Preview Production Build
```bash
npm run preview
```
Serves `dist/` locally at `http://127.0.0.1:4173`.

---

## Folder & File Structure

```text
genisys/
├── index.html                  # App entry HTML, SEO meta, preloads & CSS typing preloader
├── package.json                # Project metadata, scripts & dependencies (three, vite)
├── package-lock.json           # Locked dependency versions
├── components.json             # shadcn configuration with React Bits Pro registry + license header
├── tsconfig.json               # shadcn-compatible path aliases (@/* -> ./src/*)
├── vite.config.js              # Vite configuration (base path, dev/preview ports, build target)
├── README.md                   # Project documentation (this file)
│
├── public/                     # Static assets copied directly to dist/ at build time
│   ├── site.css                # Compiled base/utility stylesheet
│   ├── artworks-manifest.json  # Metadata manifest for all 50 gallery/canvas artworks (filename, width, height)
│   ├── artworks/               # 50 artwork images rendered in the 3D canvas & /gallery page
│   ├── fonts/                  # Self-hosted webfont files (.ttf / .woff2)
│   │   ├── ClashDisplay-Variable.ttf
│   │   ├── GeistMono-latin.woff2
│   │   ├── Orbitron-latin.woff2
│   │   ├── Silkscreen-400-latin.woff2
│   │   ├── Silkscreen-700-latin.woff2
│   │   └── Unbounded-latin.woff2
│   └── images/                 # Branding logos & event posters
│       ├── Genisys-cc.png      # Header logo mark (desktop & mobile)
│       ├── Genisys-Photoroom.png # Hero & preloader logo
│       ├── Genisys_fevicon.png # Site favicon
│       ├── logo-suiit.png      # SUIIT crest logo
│       ├── logo-cc-icon-og.png # Legacy logo asset
│       └── events/             # Event poster images
│           ├── FTBI.png
│           ├── HACKVERSE 2.0.png
│           └── Tech Parliament.png
│
├── src/                        # Application source code
│   ├── main.js                 # App shell, SPA router, pages, hero scroll logic, explore mode & preloader timing
│   ├── scene.js                # Three.js InfiniteCanvas 3D artwork tunnel, shaders, drift & scroll control
│   ├── data.js                 # Site content: nav links, social links, events, stats, team, timeline & contributors
│   ├── eventDescriptions.js    # Markdown descriptions for event detail pages
│   ├── artworks.js             # Exported ARTWORKS array generated from public/artworks-manifest.json
│   ├── animations.js           # Scroll progress UI, reveal-on-scroll observers & route animations
│   ├── anniversarySparks.js    # Decorative spark particles markup for anniversary event cards
│   ├── GooeyNav.jsx            # React Bits GooeyNav component (WebGL gooey pill nav)
│   ├── GooeyNav.css            # GooeyNav component styles
│   ├── GooeyNavMount.jsx       # Mounts GooeyNav into the desktop header with site palette
│   ├── CardSwap.jsx            # React Bits CardSwap component (project card stack)
│   ├── CardSwap.css            # CardSwap component styles
│   ├── CardSwapMount.jsx       # Mounts CardSwap on the Achievements page
│   ├── InfiniteGallery.jsx     # Standalone Three.js Infinite Gallery (React Bits Pro-compatible props)
│   ├── InfiniteGallery.css     # Infinite Gallery HUD, loader, focus pill & fallback styles
│   ├── InfiniteGalleryMount.jsx # Mounts Infinite Gallery on /gallery with GENISYS palette
│   └── styles.css              # Theme color palette overrides, custom components, layout & animations
│
└── dist/                       # Generated production build output (created by `npm run build`)
```

---

## Color Scheme

The site uses a cohesive dark navy & teal palette defined in `src/styles.css` (overriding CSS custom properties in `public/site.css`):

| Role | Hex | RGB |
| :--- | :--- | :--- |
| Deep Background / Preloader / Fog | `#0B132B` | `rgb(11, 19, 43)` |
| Surface / Cards / Navigation | `#1C2541` | `rgb(28, 37, 65)` |
| Secondary / Midtone / Borders | `#3A506B` | `rgb(58, 80, 107)` |
| Primary Accent / Highlights / Buttons | `#5BC0BE` | `rgb(91, 192, 190)` |

---

## Key Features & Customization

### Preloader (`index.html` & `src/main.js`)
- Displays the `Genisys-Photoroom.png` logo with a pure-CSS **`GENISYS` typing animation**, blinking `#5BC0BE` cursor, and progress bar.
- Controlled by `PRELOADER_MIN_MS` (currently `2600` ms) and `PRELOADER_MAX_MS` (`5800` ms) in `src/main.js`.

### Hero Scroll-Driven Artwork Tour (`src/main.js` & `src/scene.js`)
- The hero is wrapped in a sticky scroll container (`#cc-hero-scroll`, `h-[320svh]`).
- Scrolling fades out the hero overlay and drives `scene.setScrollProgress(progress)` to glide through the 3D artwork canvas.
- Clicking the **`Scroll to explore`** pill (`#cc-explore-btn`) enters free interactive canvas explore mode (`drag` to pan, `WASD` to move, `Q/E` for up/down, `scroll` to zoom, `Esc` to exit).
- A **`Skip ↓`** button (`#cc-skip-hero`) in the bottom-right corner smoothly scrolls directly to the Events section.

### Infinite Gallery (`src/InfiniteGallery.jsx`)
- The `/gallery` page opens with an interactive 3D field of all artworks, followed by the full archive grid and lightbox.
- **Controls**: drag or swipe to drift, scroll or pinch to fly forward/back, click an artwork (or press `Enter`) to focus it, then click again / backdrop / `Esc` to return. Arrow keys or `A/D` pan, `W/S` or `+/-` fly, and pointer movement adds subtle parallax.
- The component accepts the documented React Bits Pro Infinite Gallery props (`images`, `density`, `imageSize`, `cellSize`, `viewRange`, `fogNear`, `fogFar`, `dragSpeed`, `driftAmount`, `friction`, `autoZoom`, `imageRadius`, `focusDim`, `hoverClarity`, `edge`, `theme`, `backgroundColor`, `fogColor`, `allowPageScroll`, `dpr`, `onImageClick`, etc.) and respects `prefers-reduced-motion`.
- Artwork textures use the rounded-corner / teal-edge shader and fog matched to the site palette (`#0B132B`, `#1C2541`, `#3A506B`, `#5BC0BE`), so gallery content updates automatically when `ARTWORKS` changes.
- `components.json` is preconfigured for `@reactbits-starter` and `@reactbits-pro` registries via `Authorization: Bearer ${REACTBITS_LICENSE_KEY}`. To install the official Pro component instead of the bundled standalone implementation, set `REACTBITS_LICENSE_KEY` in `.env.local` (already git-ignored) and run:
  ```bash
  npx shadcn@latest add @reactbits-starter/infinite-gallery-tw
  ```
  Note: the project does not use Tailwind, so the `-tw` output needs either Tailwind setup or adaptation to the existing CSS tokens.

### Updating Artworks
1. Replace or add image files inside `public/artworks/`.
2. Update `public/artworks-manifest.json` and `src/artworks.js` with each image's URL and `{ width, height }`.
3. Run `npm run build`.

### Updating Events, Team & Links
- Edit `src/data.js` to update:
  - `SOCIALS` (GitHub, LinkedIn, Instagram, Email)
  - `EVENTS` (title, date, time, venue, poster image in `public/images/events/`)
  - `CONTRIBUTORS` (rendered in the footer as `Build by ...`)
  - `STATS`, `VERTICALS`, `TEAM`, and timeline milestones
- Edit `src/eventDescriptions.js` to customize the markdown body of individual event detail pages.

---

## Contact & Socials

- **Contact form**: Submitting the form on `/contact` opens Gmail compose in a new tab with the subject filled in and addressed to `genisys.codingclub@suiit.ac.in`, with the sender's name, email and message pre-filled in the body. The visitor sends the email from their own Gmail account.
- **Email links**: Clicking the `genisys.codingclub@suiit.ac.in` address anywhere on the site (contact page, footer, social icon) opens Gmail compose in a new tab addressed to the club, so the visitor can send from their own account.
- **Instagram**: [instagram.com/genisys_suiit](https://www.instagram.com/genisys_suiit/)
- **LinkedIn**: [linkedin.com/company/genisys-suiit](https://www.linkedin.com/company/genisys-suiit/)
- **GitHub**: [github.com/genisys-suiit](https://github.com/genisys-suiit)

---

*Build by Bibhuprasad*

