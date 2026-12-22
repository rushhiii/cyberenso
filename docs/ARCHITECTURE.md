# Architecture

## Runtime

CyberEnsō is a static multi-page application. `index.html`, `create.html`,
`history.html`, and `about.html` are separate entry points connected by the
shared navigation. Each page loads `assets/theme.js` in the head (so the saved
theme applies before the first paint), `assets/app.css`, and `assets/app.js`.
There is no framework runtime or server dependency. Fonts are self-hosted in
`assets/fonts/`; nothing is loaded from a CDN.

The old compiled export in `assets/index-CF1CkH1m.js` is not used by the live
pages. Keeping the current logic in a small readable module makes the hashing,
SVG generation, navigation, and history behavior easy to maintain.

## Data flow

```text
editor fields
    ↓
browser form state
    ↓
browser digest / digit stream
    ↓
SVG arc paths
    ↓
screen preview → SVG download
                 → localStorage history
```

No user text is sent to an API. The browser does all hashing, rendering, and
history storage. An item in History links back to the editor with its local
record ID.

The current readable implementation includes a compact browser BLAKE2b
implementation and preserves the original decimal digest digit stream,
60-path layering, `Io` randomness, and `Vo` angle formulas. The original
`Ro` SVG arc can resolve to a different circle center when enlarged, so the
same original angles are sampled on a centered circular track. This keeps the
hash behavior and brush variation faithful while producing the intended open
Ensō silhouette at the larger presentation radius.

Quote content is kept separately in `assets/quotes.json`; the editor loads it
when “Use a quote” is selected, and the home page uses it for its shelf of six
pieces. Shelf pieces use variations seeded from their text, so they look the
same on every visit.

## Browser storage

| Key | Storage | Holds |
| --- | --- | --- |
| `cyberenso-history` | localStorage | Saved marks, newest first, at most 30 |
| `cyberenso-draft` | localStorage | The unsaved editor draft |
| `cyberenso-theme` | localStorage | `light` or `dark` |
| `cyberenso-handoff` | sessionStorage | The line typed on the home page, read once by the editor |

The home page hands its line to the editor through sessionStorage rather than
the URL, so the text never appears in a request to the host.

## Deployment

Vercel serves the repository root as a static site. There is no build step.
The `main` branch is connected to the production project, so a push to
GitHub triggers a new deployment automatically.

When adding assets, place them in `assets/` and reference them from
`index.html` with a relative `./assets/...` URL. Keep the root entry point
named `index.html` so static hosts can discover it.
