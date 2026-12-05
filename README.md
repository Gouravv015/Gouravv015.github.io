# Akhil Saurabh — Portfolio

**Live:** https://gouravv015.github.io/

A one-page, motion-led portfolio for **Akhil Saurabh**, AI Software Engineer (ProductSquads / Praveg.ai, Ahmedabad).
It is built with plain HTML, CSS and JavaScript modules: there's no framework and no build step. GSAP, Lenis, three.js and anime.js are loaded from a CDN.

Designed and developed by **Gourav**.

---

## What's on the page

| Section | What it does | Code |
|---|---|---|
| **Preloader + Hero** | Akhil's 3D head drawn as coloured ASCII over a field of ASCII stars. | `hero-ascii.js`, `motion.js` |
| **About** | A statement whose words fill in as you scroll. The text wraps around a robot sticker. | `script.js` |
| **Work** | "Things I've built" starts huge and shrinks into place. Then the project cards turn on a 3D drum as you scroll, with a Border Glow and a tilt toward the cursor. | `script.js`, `drum.js` |
| **Case studies** | A full-screen panel for each project: a hero in the project's colour, before → after numbers that count up, what was built, the stack, links, and a "next case" button. | `drum.js` |
| **Toolkit** | A 3D mechanical keyboard. Typing on your real keyboard presses its keys. Four red role keys (DevOps, Full Stack, AI Engineer, Data Science) light up that role's skills. | `keyboard.js` |
| **Journey** | A pinned timeline: a line draws across the screen and each chapter appears as you scroll. | `journey.js` |
| **Things that fuel me** | A leather-bound book that rises in, opens page by page with draggable stickers, then closes and leaves. | `fuel.js` |
| **Contact** | Email / LinkedIn / GitHub / Twitter tiles with a flame in each brand's colour on hover. Beside them hangs a physics ID card you can grab and swing. | `contact.js`, `contact-flames.js`, `lanyard.js`, `card-back.js` |
| **Message forms** | "Send a message" on the ID card writes to Akhil, and the footer credit writes to Gourav. You slide to send, and the message goes straight to that person's inbox. | `msg.js`, `slide-commit.js` |
| **Navbar** | A wide bar that shrinks into a pill as you scroll. It has the Pill Nav links plus Blog and Resume buttons. | `script.js`, `style.css` |

## Tech

- **GSAP 3.13 + ScrollTrigger:** all scroll choreography (pins, scrubs, reveals).
- **Lenis 1.3:** the only smooth-scroll engine, wired into ScrollTrigger.
- **three.js 0.170:** the ASCII head, the keyboard, the project drum (CSS3DRenderer) and the ID card.
- **anime.js 4:** the book's page animations.
- **Web3Forms:** form-to-email delivery for the message forms.
- **Open-Meteo:** the live weather on the back of the ID card.
- **Fonts:** Urbanist (headings) and Space Grotesk (everything else). IM Fell and Caveat are used only inside the book.

Libraries load from jsDelivr through an import map in `index.html`.

### Performance

- `perf.js` picks a quality tier for each device: phones and weaker laptops get fewer pixels and lighter 3D.
- Each WebGL canvas pauses when it's off screen or the tab is hidden.
- Each canvas lowers its own resolution if frames run slow.
- The ID card stops rendering once it has settled.
- `prefers-reduced-motion` is respected: smooth scrolling and scrubbed timelines are skipped and the final states are shown.

## Project structure

```
index.html          the page: markup for every section, the import map, the scripts
style.css           all styles, grouped by section
script.js           Lenis + ScrollTrigger setup, About, the work title, the navbar
motion.js           hero intro and shared reveal motion
hero-ascii.js       the ASCII 3D head
drum.js             project cards on the drum + the case-study panel (project data lives here)
keyboard.js         the 3D keyboard and role keys
journey.js          the journey timeline
fuel.js             the "Things that fuel me" book
contact.js          the Contact section: tiles + ID card setup
contact-flames.js   the flame tiles (one shared WebGL context)
lanyard.js          ID card physics and rendering (port of React Bits' Lanyard)
card-back.js        back of the ID card: workplace logo and live weather
msg.js              the message dialog (Web3Forms)
slide-commit.js     slide-to-send control (port of React Bits' Slide Commit)
perf.js             device-quality tier and adaptive resolution
assets/             images, 3D models, sounds, resume.pdf
tools/              local scripts (not used by the site at runtime), see below
```

### tools/

| Script | Purpose |
|---|---|
| `serve.py` | Local preview server that only serves files that would be published (tracked + untracked-but-not-ignored), so `.git/` and private files are never exposed. |
| `cutout.py` | Cuts the hero mood frames out of their white background. |
| `bake_cutouts.py` | Bakes the paper-cutout outline and shadow into the sticker and preloader images, so the browser doesn't redraw them with CSS filters. |
| `bake_leather.py` | Pre-renders the book cover's pebbled-leather grain as a small seamless tile. |
| `optimize_glb.py` | Shrinks the 3D head model (`head.glb`) to a light low-poly version. |
| `project_art.py` | Draws the line-art illustrations on the work cards (`assets/work/`). |

## Run it locally

You only need Python 3:

```bash
python tools/serve.py 8787
```

Then open http://localhost:8787.

Use `tools/serve.py` rather than `python -m http.server`: it only serves publishable files.

## Editing content

- **Projects and case studies:** the `projects` and `cases` arrays at the top of `drum.js`.
- **Skills and role keys:** `ROLES` and the key legends in `keyboard.js`.
- **Journey chapters:** the markup in `index.html` (`#journey`).
- **Contact links:** the tiles in `index.html` (`#contact`).
- **Resume:** replace `assets/resume.pdf`.
- **Blog link:** the Blog button in the navbar (`index.html`).
- **ID card back:** `PLACE` (city, coordinates, timezone) and `BACK_LOGO` in `card-back.js`.

## Deploying

The site is served by **GitHub Pages** straight from the `main` branch root of this repo.

1. Bump the cache-busting version on every asset in `index.html` (the `?v=N` query strings). Pages caches files for about 10 minutes.
2. Commit and push to `main`.
3. Pages republishes in a minute or two.

## Privacy

`assets/akhil.jpg` (the original photo) is gitignored and never published. The site uses processed versions only.

## Credits

- [React Bits](https://reactbits.dev) by David Haz (MIT + Commons Clause): ported to plain JS.
  - Lanyard
  - Pill Nav
  - Slide Commit
  - Border Glow
  - Tilted Card
  - The Shader Card idea
- The Resume button's hover follows the "Start Exploring" button on [victor.work](https://victor.work).
- Motion patterns adapted from Gourav's earlier projects [`akhil-portfolio`](https://github.com/Gouravv015/akhil-portfolio) and [`masihuddin-portfolio`](https://github.com/Gouravv015/masihuddin-portfolio).
- Brand logos via [Simple Icons](https://simpleicons.org).
- Praveg.ai and ProductSquads logos belong to their owners.
- Weather data by [Open-Meteo](https://open-meteo.com).
- Third-party images and cut-outs belong to their respective owners and are used here for a personal, non-commercial portfolio.

© Akhil Saurabh. Site design and code by Gourav.
