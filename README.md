<div align="center">

<img src="public/icon-192.png" alt="Tulxit logo" width="96" height="96" />

# Tulxit

**All your daily developer tools in one place.**<br/>
No login. No backend. Everything runs locally in your browser.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![PWA](https://img.shields.io/badge/PWA-offline%20ready-5A0FC8?logo=pwa&logoColor=white)](#-features)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)

[Features](#-features) ·
[Screenshots](#-screenshots) ·
[Tools](#-tools) ·
[Getting started](#-getting-started) ·
[Deploy](#-deploy) ·
[License](#-license)

<br/>

<img src="docs/screenshots/palette-dark.png" alt="Tulxit with the command palette open (dark theme)" width="880" />

</div>

---

## ✨ Features

|  |  |
| --- | --- |
| 🔒 **Private by design** | Everything is processed in your browser. Keys, text, and files are never sent to a server. |
| 🧰 **26 tools, 5 groups** | Crypto, formatters, generators, converters, diagrams, OCR, and more. |
| ⚡ **Command palette** | Press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>K</kbd> to jump to any tool. |
| 🌗 **Light / dark / system** | Theme is applied before first paint, so there is no flicker. |
| ⭐ **Favorites & history** | Pin tools and quickly reopen the ones you use most. |
| 📱 **PWA & offline** | Installable, with a service worker that only pre-caches when the network is quiet. |
| 🚀 **Fully static** | Next.js static export (`out/`). Host it anywhere that serves files. |
| 💾 **Backup & restore** | Export or import all local data (projects, documents, settings). |

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/formatter.png" alt="Formatter" /><br/>
      <sub><b>Formatter</b>: JSON, XML, YAML, SQL, and conversions</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/crypto.png" alt="Encrypt & Decrypt" /><br/>
      <sub><b>Encrypt &amp; Decrypt</b>: hash, HMAC, AES, RSA, JWT</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/codesnap-dark.png" alt="Codesnap" /><br/>
      <sub><b>Codesnap</b>: turn code into shareable images</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/diagram.png" alt="PlantUML diagram" /><br/>
      <sub><b>PUML Diagram</b>: sequence diagrams with live preview</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/markdown.png" alt="Markdown editor" /><br/>
      <sub><b>Markdown</b>: GFM, KaTeX, Mermaid, export HTML/PDF</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/livecode.png" alt="Livecode" /><br/>
      <sub><b>Livecode</b>: HTML/CSS/JS editor, console, and preview</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/regex.png" alt="Regex tester" /><br/>
      <sub><b>Regex Tester</b>: highlights, groups, explanations</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/cssgen.png" alt="CSS generator" /><br/>
      <sub><b>CSS Generator</b>: shadow, gradient, glassmorphism, flex/grid</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/git.png" alt="Git Q&A" /><br/>
      <sub><b>Git</b>: searchable Q&amp;A with copy-ready commands</sub>
    </td>
    <td align="center">
      <img src="docs/screenshots/color.png" alt="Color tool" /><br/>
      <sub><b>Color</b>: conversion, WCAG contrast, palettes</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>Binary calculator and mobile view</b></summary>
<br/>
<table>
  <tr>
    <td align="center" width="65%">
      <img src="docs/screenshots/devcalc.png" alt="Binary calculator" /><br/>
      <sub><b>Binary</b>: bases, bitwise, KB vs KiB, chmod, IEEE-754</sub>
    </td>
    <td align="center" width="35%">
      <img src="docs/screenshots/mobile-color.png" alt="Mobile layout" width="240" /><br/>
      <sub><b>Responsive</b> layout on mobile</sub>
    </td>
  </tr>
</table>
</details>

---

## 🧰 Tools

### Utilities

| Tool | Path | What it does |
| --- | --- | --- |
| **Encrypt & Decrypt** | `tools/crypto/` | Hash, HMAC, AES (GCM/CBC/CTR/ECB, OpenSSL format), ChaCha20-Poly1305, Blowfish, RC4, RSA-OAEP/PSS, ECDSA, Ed25519, ECDH, PEM/JWK key generator, bcrypt, Argon2id, scrypt, PBKDF2, encoding, JWT. Verified against OpenSSL, Node, and Python vectors. 3DES is not available. |
| **Time** | `tools/time/` | Now, conversion, difference, add/subtract, timezone, and **Cron** (explanation plus next runs per timezone, DST-aware). |
| **Generator** | `tools/generator/` | UUID v1/v4/v7, ULID, NanoID, KSUID (batch up to 1,000), password, passphrase, fake data (id_ID), **Lorem ipsum**, and placeholder SVG images. |
| **QR Code** | `tools/qr/` | Own QR encoder (versions 1–40, L/M/Q/H), WiFi/vCard/email payloads, SVG/PNG download, QR reading via `BarcodeDetector`. |
| **Doodle (Coret-coret)** | `tools/coret/` | Free-drawing canvas with pen, text, eraser, colors, undo, and PNG export. Autosaved to IndexedDB. |

### Text & Data

| Tool | Path | What it does |
| --- | --- | --- |
| **Formatter** | `tools/formatter/` | JSON (beautify, minify, validate, sort keys, tree, JSONPath), XML (XPath), YAML, conversion between JSON/YAML/XML/CSV/Properties/.env/TOML, SQL/HTML/CSS/JS/TS beautify and minify, text cleaning, transform, and statistics. |
| **Markdown** | `tools/markdown/` | Editor with live preview, GFM, KaTeX, Mermaid, code highlighting, front matter, `[TOC]`, open/save `.md`, export HTML and PDF. Content is sanitized with DOMPurify. |
| **Diff Checker** | `tools/diff/` | Own Myers diff, side-by-side or unified, line and word highlights, ignore whitespace/case/key order, change navigation (<kbd>F7</kbd>), copy unified patch. |

### Code

| Tool | Path | What it does |
| --- | --- | --- |
| **Livecode** | `tools/livecode/` | HTML/CSS/JS playground with explorer, console + REPL, sandboxed iframe preview, IndexedDB projects, ZIP export, share via URL hash. |
| **JSON → Code** | `tools/json-code/` | Java (Jackson, Lombok, record, POJO), TypeScript + Zod, Go, Kotlin, C#, Python (dataclass/pydantic), JSON Schema. |
| **cURL Converter** | `tools/curl/` | cURL to fetch, Axios, Node https, Python requests, Java HttpClient, RestTemplate, WebClient, OkHttp, Go, PHP. |
| **Regex Tester** | `tools/regex/` | Highlights, named groups, replace, token explanation, common patterns. Runs in a Web Worker with a 1.5 s timeout. |
| **URL & HTTP** | `tools/url/` | URL parser, encode/decode, query builder, HTTP cheat sheet, **CIDR / subnet** calculator (IPv4 + IPv6), and common ports. |
| **.gitignore Generator** | `tools/gitignore/` | 47 templates (language, framework, editor, OS) with presets and autocomplete. Output is ordered so negation rules keep working. |
| **Meta Tags & SEO** | `tools/meta/` | Meta, Open Graph, Twitter Card with share-card preview and checks; generates `robots.txt` and `sitemap.xml`. |
| **Binary** | `tools/devcalc/` | Base conversion (BigInt, two's complement), bitwise ops, KB vs KiB, `chmod`, IEEE-754 float32/64. |
| **Seeder** | `tools/seeder/` | Define columns and types, then generate SQL `INSERT`, JSON, CSV, or a Laravel seeder. |

### Visual

| Tool | Path | What it does |
| --- | --- | --- |
| **PUML Diagram** | `tools/diagram/` | Own SVG renderer for a PlantUML sequence-diagram subset (not the official engine), visual builder, colors, export `.puml`/SVG/PNG, copy as Mermaid, share link, version history. |
| **Codesnap** | `tools/codesnap/` | Code to image: ~19 languages, 14 themes, backgrounds, window frames, line highlights, export PNG 1×/2×/4× and SVG, copy to clipboard. |
| **Images & Base64** | `tools/image/` | Compress, resize, convert, two-way Base64, read and strip EXIF without re-compression. |
| **Image to Text** | `tools/ocr/` | OCR with Tesseract.js (lazy-loaded), 18 languages, pre-processing (scale, contrast, Otsu, invert, rotate). Assets can be self-hosted with `npm run ocr:assets`. |
| **Color** | `tools/color/` | HEX/RGB/HSL/HWB/OKLCH conversion, WCAG contrast with suggestions, palettes, and 50–950 scales. |
| **CSS Generator** | `tools/cssgen/` | Box-shadow, gradient, border-radius, glassmorphism, and a flexbox/grid playground. |
| **SVG Optimizer** | `tools/svg/` | Conservative own optimizer (not SVGO) with before/after preview and warnings for scripts or external references. |
| **Favicon & App Icon** | `tools/favicon/` | One image to `favicon.ico`, PNG sizes, Apple touch icon, maskable icon, `site.webmanifest`, and a `<head>` snippet, as a ZIP. |

### Documents

| Tool | Path | What it does |
| --- | --- | --- |
| **Git** | `tools/git/` | 39 formal Q&A entries in 10 groups with copy-ready commands and a Values panel for placeholders. Recovery scenarios reference dangitgit.com (© Katie Sylor-Miller). |

---

## 🚀 Getting started

**Requirements:** Node.js 20+ (22 recommended) and npm.

```bash
git clone <your-repo-url> tulxit
cd tulxit
npm install
npm run dev        # http://localhost:3000
```

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Build the static site into `out/`. |
| `npm run preview` | Serve the `out/` folder locally. |
| `npm run typecheck` | Run TypeScript without emitting files. |
| `npm run check` | Run every logic check below. |
| `npm run test:browser` | UI and PWA tests in Chromium (needs `npx playwright install chromium`). |
| `npm run ocr:assets` | Copy the OCR worker, WASM core, and language data to `public/ocr/` (`OCR_LANGS=eng,ind`). |

<details>
<summary><b>Individual checks</b></summary>

```bash
npm run check:crypto      # needs `openssl`
npm run check:markdown
npm run check:formatter
npm run check:time
npm run check:generator   # and check:generator2
npm run check:regex
npm run check:diff        # needs `patch`
npm run check:jsoncode    # uses javac/tsc/python3 if available
npm run check:curl        # needs curl, python3 + requests, java 11+
npm run check:ocr
npm run check:git         # needs `git`
npm run check:gitignore
npm run check:livecode    # needs unzip, python3
npm run check:color
npm run check:url
npm run check:cidr
npm run check:qr          # python3 + opencv-python
npm run check:image       # python3 + Pillow
npm run check:diagram
npm run check:codesnap
npm run check:cssgen
npm run check:lorem
npm run check:devcalc
npm run check:meta
npm run check:svg
npm run check:favicon
npm run check:seeder
npm run check:coret
npm run check:hashshare
npm run check:backup
npm run check:store
npm run check:quota
npm run check:history
npm run check:legacy
npm run check:nudge
npm run check:components  # performance guard: registry vs component map, preloader, fonts
```

</details>

---

## 🌐 Deploy

Tulxit is a plain static export, so any static host works (Cloudflare Pages, Netlify, GitHub Pages, Nginx, and so on).

```bash
npm run build      # output goes to out/
```

Upload or serve the `out/` folder. No environment variables are needed. Recommended response headers:

| Path | Header |
| --- | --- |
| `/sw.js` | `Cache-Control: public, max-age=0, must-revalidate` and `Service-Worker-Allowed: /` |
| `/manifest.webmanifest` | `Content-Type: application/manifest+json` |

> The site uses `trailingSlash: true`. If your host needs it, configure a fallback to `404.html`.

---

## ➕ Adding a new tool

1. Add an entry in `tools/registry.ts` (slug, name, category, keywords, icon).
2. Create the client component in `tools/<slug>/`, then register it in `tools/components.ts` (lazy-loaded).
3. Set `ready: true` in the registry. The menu, search, home page, and `/<slug>/` route are generated automatically.

New icons go in `components/icons.tsx`.

## 🗂️ Project structure

```text
app/            layout, home, settings, tool pages (app/(tools)/[slug])
components/     Shell (sidebar + topbar), command palette, ToolView, icons
lib/            store (zustand + localStorage), IndexedDB wrapper, history, backup, quota
tools/          registry.ts, components.ts, and one folder per tool
public/         icons, manifest, service worker, offline page
tests/browser/  Playwright interface and PWA tests
docs/           README screenshots
```

<details>
<summary><b>Technical notes</b></summary>

- **Rebranding (Palugada → Tulxit):** local data from the old name is migrated automatically (`lib/legacy.ts`, `lib/idb.ts`, `public/sw.js`). Remaining "palugada" strings are intentional and only used for migration paths and tests.
- **PWA:** the service worker registers only in production builds. Updates apply after all tabs are closed (no `skipWaiting`). Bump `VERSION` in `public/sw.js` when the cache strategy changes.
- **Livecode:** the preview iframe uses `sandbox="allow-scripts allow-forms allow-modals"` without `allow-same-origin`, so user code cannot read Tulxit's localStorage, cookies, or DOM. Projects opened from share links are never auto-run. The editor is still a `textarea`.
- **Storage:** IndexedDB v2 with tiered migrations (`lib/idb.ts`), at most 50 entries per tool with atomic discard, and a quota check before every write. Preferences live in one `localStorage` key: `tulxit:settings`.
- **Crypto:** all logic except bcrypt, Argon2id, and BLAKE3 is dependency-free and tested against OpenSSL, Node, and Python `cryptography` vectors (`tools/crypto/vectors.json`). Keys and plaintext are never stored.
- **Markdown:** autosaves to `localStorage` (`tulxit:markdown:doc`). HTML export loads the KaTeX CSS from a CDN.
- **Performance:** tool chunks are lazy-loaded behind `ToolSkeleton` and warmed on hover/focus. The service worker skips pre-caching on 2G or data-saver connections. If `npm run dev` feels slow, that is per-route compilation, so measure on the production build.
- **Old Scratchpad:** `tools/scratchpad/` is still in the repo but not registered in the menu. Its notes stay in IndexedDB and are included in backups.
- **Fonts:** Inter and Comic Neue are fetched from Google Fonts by `next/font` at build time, so the first `npm run build` needs internet access.
- **Browser tests:** `tests/browser/` bundles components with esbuild and a `lucide-react` stub. It does not replace a real Next.js build.

</details>

---

## 📄 License

Tulxit is released under the [Apache License 2.0](LICENSE). You may use, modify, and distribute it, including commercially.

When you redistribute Tulxit or a derivative work, you must keep the [`LICENSE`](LICENSE) file, retain the attribution in the [`NOTICE`](NOTICE) file (**Salusi, [salusi.web.id](https://salusi.web.id)**), and state any changes you made.

## ☕ Support

If Tulxit saves you time, you can support its development on [SociaBuzz](https://sociabuzz.com/salusi/tribe).

<div align="center">
<sub>Made with ☕ by <a href="https://salusi.web.id">Salusi</a></sub>
</div>
