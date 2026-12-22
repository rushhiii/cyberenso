<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/home-dark.webp">
  <img src=".github/assets/home-light.webp" alt="The CyberEnsō home page: a dark ensō on a cream glazed tile, set on speckled clay, beside the headline “Turn a thought into a mark.”">
</picture>

<h1 align="center">CyberEnsō</h1>

<p align="center">
  Turn a poem or a thought into an ensō: one open circle of sixty brushstrokes,<br>
  drawn from a hash of your words, entirely in your browser.
</p>

<p align="center">
  <a href="https://cyberenso.vercel.app"><img alt="Live site" src="https://img.shields.io/badge/live-cyberenso.vercel.app-3a6550?style=for-the-badge&labelColor=18130f"></a>
  <img alt="HTML" src="https://img.shields.io/badge/HTML-2d241d?style=for-the-badge&logo=html5&logoColor=ecdfcc">
  <img alt="CSS" src="https://img.shields.io/badge/CSS-2d241d?style=for-the-badge&logo=css&logoColor=ecdfcc">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-2d241d?style=for-the-badge&logo=javascript&logoColor=ecdfcc">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-2d241d?style=for-the-badge&logo=vercel&logoColor=ecdfcc">
  <a href="LICENSE"><img alt="Licence: all rights reserved" src="https://img.shields.io/badge/licence-all_rights_reserved-2d241d?style=for-the-badge&labelColor=18130f"></a>
</p>

<p align="center">
  <a href="#what-is-an-ensō">What is an ensō?</a> ·
  <a href="#a-short-tour">Tour</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#features">Features</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#credits">Credits</a>
</p>

---

CyberEnsō is a small, browser-only tool for making a digital **ensō**, the
single circular brushstroke of Zen calligraphy, kept as a record of a moment.
Write a line, choose a glaze, and keep the mark you get as SVG, PNG or a print
file. There is no server, no account and no database: the text is processed in
the browser.

<p align="center">
  <img src=".github/assets/drawing.gif" width="300" alt="An ensō drawing itself in one breath, its sixty strokes appearing in sequence around the circle.">
  <br>
  <sub>Each mark draws itself in one breath, stroke by stroke.</sub>
</p>

## What is an ensō?

An ensō (円相, “circle form”) is a Zen ink painting made in one spontaneous
stroke. It can stand for emptiness, fullness, imperfection, movement, and the
state of the person who made it. The opening matters too: the circle does not
need to be geometrically complete to feel complete.

The term belongs to the tradition of Japanese Zen art, ink painting and
calligraphy, and the brush and ink movement relate to *sumi-e*. Drawing an ensō
can be a contemplative practice, sometimes called *hitsuzendō*, “the way of
the brush.” An open circle may suggest movement and the beauty of
imperfection; a closed circle may suggest completeness. See the
[Wikipedia article on Ensō](https://en.wikipedia.org/wiki/Ens%C5%8D) for an
overview and references.

CyberEnsō translates that idea into a digital process. The text is hashed, and
the digest becomes the digit stream for a family of layered arcs. A small
change to the words gives a different mark; the original generator also adds
small random endpoint variations, so each rendering keeps a hand-made quality.

## A short tour

### The studio

Write a title, a name and the words. The mark redraws as you type, and the
status line under the tile shows the length of the text and the start of its
BLAKE2b digest.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/studio-dark.webp">
  <img src=".github/assets/studio-light.webp" alt="The studio page: the mark on a large tile at left, and the desk at right with title, author, content, corner text, seven glaze chips and the Save, Share and Download actions.">
</picture>

### The shelf

Saved marks sit on a kiln shelf as glazed tiles with their inscriptions. Empty
places are plain bisque tiles, so you can see how much room is left.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/shelf-dark.webp">
  <img src=".github/assets/shelf-light.webp" alt="The History page: rows of glazed tiles in shino, ruri, oribe, ash and tenmoku glazes resting on wooden shelves, each with its title and author below.">
</picture>

### On a phone

The same pages fit a phone, with the shelf's Share, Download and Remove
actions as icon buttons.

<p align="center">
  <img src=".github/assets/phones.webp" alt="Three phone screens side by side: the home page, the studio, and the History shelf." width="820">
</p>

## How it works

```mermaid
flowchart LR
  A["Your words"] --> B["UTF-8 bytes"]
  B --> C["BLAKE2b-256<br>digest"]
  C --> D["Decimal<br>digit stream"]
  D --> E["60 layered arcs"]
  E --> F["SVG mark"]
  F --> G["PNG · print file · share"]
```

1. The four static pages share one stylesheet and one script, with no build
   step.
2. The studio keeps the title, author, text, glaze and direction as ordinary
   form state.
3. The text is hashed in the browser with the original BLAKE2b algorithm. The
   digest bytes become the digit stream used by the original arc logic.
4. The renderer emits an SVG of 60 layered `<path>` elements. The paths follow
   a large, stable circular sweep and leave a brush-like opening near the lower
   edge, instead of collapsing into a shallow U-shape.
5. Exports are drawn from that SVG, so the artwork stays crisp at any size.
   The SVG is the drawing itself, not a screenshot.

<p align="center">
  <img src=".github/assets/process.webp" alt="The home page's process section: the digest in hex, the digit stream beneath it, and one arc of the mark highlighted to show which digits drew it.">
</p>

For the full hashing and geometry pipeline, read
[`docs/HASHING.md`](docs/HASHING.md).

## Features

| | |
| --- | --- |
| **Write** | Title, author and text, or **Use a quote** to start from the sample poems. A line typed on the home page carries into the studio. |
| **Shape** | Seven glaze presets: Shino, Sumi, Ash, Celadon, Oribe, Ruri and Tenmoku. Custom ink and paper colours, **Change direction**, and optional corner text showing the author, title, first line or full quote. |
| **Keep** | **Save to History** (<kbd>Ctrl</kbd> <kbd>S</kbd>) keeps up to 30 marks with their colours, direction and corner text. Reopen or remove them, with undo. An unsaved draft is kept, so the studio opens where you left it. |
| **Give** | Download an SVG, a 2048 px PNG or a 3600 px print file (12 in at 300 dpi), or share the image where the browser supports it. Otherwise the image is copied or downloaded. |

## Design

The site is set as a potter's studio. Speckled stoneware clay is the ground,
with tenmoku glaze in the dark theme. Each mark is a glazed tile, and History
is a kiln shelf.

- **Motion with a reason.** The stroke draws itself when a mark is made, typing
  crossfades between marks, and saving gives the tile a brief kiln glow before
  it travels to History. The theme switch opens as a circle from the toggle.
  All motion turns off when the system asks for reduced motion.
- **One accent.** Oribe green is the only accent colour: the main action, the
  current page, the chosen glaze and keyboard focus.
- **Type.** Zen Old Mincho and Zen Kaku Gothic New, self-hosted under the SIL
  Open Font License.
- **Light and dark.** Light is the default. Your choice is remembered and
  applied before the first paint, so pages never flash the wrong theme.

## Privacy

Nothing you write leaves the browser. There are no analytics and no server
code. A line carried from the home page to the studio travels in
`sessionStorage`, not in the URL.

| Key | Storage | Holds |
| --- | --- | --- |
| `cyberenso-history` | `localStorage` | Up to 30 saved marks |
| `cyberenso-draft` | `localStorage` | The unsaved studio draft |
| `cyberenso-theme` | `localStorage` | Your light or dark choice |
| `cyberenso-handoff` | `sessionStorage` | The home-page line, until the studio opens |

Clearing the site's data in your browser removes all of it.

## Repository layout

```text
.
├── index.html                 # Home: try a line, see the process
├── create.html                # The studio
├── history.html               # The kiln shelf of saved marks
├── about.html                 # Ensō and hashing explanation
├── assets/
│   ├── app.js                 # Hashing, SVG generation and the interface
│   ├── app.css                # Shared visual system and responsive layout
│   ├── theme.js               # Applies the saved theme before paint
│   ├── icons.svg              # Interface icons
│   ├── fonts/                 # Zen Old Mincho and Zen Kaku Gothic New (OFL)
│   ├── quotes.json            # Quotes and poems for the studio
│   ├── manifest.json          # PWA metadata
│   └── icons and enso.png     # Favicons and social preview artwork
├── docs/
│   ├── ARCHITECTURE.md        # Runtime, storage and deployment notes
│   ├── HASHING.md             # BLAKE2b and geometry pipeline
│   └── ENSO.md                # Cultural and visual background
├── .github/assets/            # Images used in this README
├── LICENSE
└── README.md
```

The older exported bundle remains in `assets/` only as historical material.
The live pages use `app.js` and do not depend on the old daily-image URLs.

## Run locally

Serve the folder over HTTP so the font, quote and icon files load:

```powershell
py -m http.server 4173
```

Open <http://localhost:4173/>. The studio, History and About pages are at
`/create.html`, `/history.html` and `/about.html`.

## Deploy

The site deploys from the `main` branch on Vercel. It is a static project, with
no build command, framework preset, environment variables or backend: Vercel
serves the HTML files and `assets/` directly.

- GitHub: <https://github.com/rushhiii/cyberenso>
- Production: <https://cyberenso.vercel.app>

## Credits

This project is a redesign and multi-page implementation inspired by the
original [CyberEnsō Ensō Generator](https://enso.utsob.me/) by **Utsob**. The
original introduced the idea of hashing the text as a destructive process, an
analogy for clearing the mind before painting an ensō. Credit and context are
also on the site's [About page](about.html).

- [Original CyberEnsō by Utsob](https://enso.utsob.me/)
- [Original project discussion on r/generative](https://www.reddit.com/r/generative/comments/r2joz9/an_ens%C5%8D_generator/)
- [Wikipedia: Ensō](https://en.wikipedia.org/wiki/Ens%C5%8D)

The poems are part of the app's sample data. The ensō itself belongs to Zen
calligraphy; this project is a contemporary digital interpretation, not a
replacement for the traditional practice.

## Licence

All rights reserved: see [`LICENSE`](LICENSE). Marks you make are yours. The
original generator is Utsob's, and the fonts keep their Open Font License.
