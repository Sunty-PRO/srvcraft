# DESIGN.md — SrvCraft Design System

> **Read DESIGN.md before any UI changes.**

SrvCraft's visual identity is a sharp, tactile **Tactical DevTools / Game Server Panel** aesthetic — the precision of Linear and Vercel with the clarity of Modrinth's game utilities. Dark-first, high-contrast, calm neutral surfaces, and game accents used sparingly.

## 1. Palette — Wet Asphalt / Graphite

A comfortable, tactile graphite base (inspired by modern IDEs and Steam/Discord dark surfaces) that is less harsh than pure black while keeping high contrast.

| Token | Hex | Tailwind | Usage |
| --- | --- | --- | --- |
| Graphite | `#16181d` | `bg-graphite` | Base page background, sticky header glass base, footer |
| Panel | `#1e2128` | `bg-panel` | Elevated cards and panels |
| Surface | `#272b34` | `bg-surface` | Interactive surfaces, inputs, hover states, icon wells |
| Recessed | `#111317` | `bg-recessed` | Recessed code / terminal blocks and output badges |
| Border | `rgba(255,255,255,0.10)` | `border-white/[0.10]` | Default 1px crisp borders |
| Border hover | `rgba(255,255,255,0.18)` | `border-white/[0.18]` | Hover / focus borders |
| Text primary | `#f3f4f6` | `text-[#f3f4f6]` | Body base and primary text |
| Text secondary | `#9ca3af` | `text-[#9ca3af]` | Descriptions and secondary copy |
| Text meta | `#6b7280` | `text-gray-500` | Mono tags, labels, and meta |

- Never use `slate-950` / `slate-900` or other blue-tinted neutrals for backgrounds. Use graphite / panel / surface / recessed.
- Cards add a subtle top inner highlight: `shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]`.
- Primary text: `text-gray-100` (`#f3f4f6`). Secondary: `text-gray-400` (`#9ca3af`). Meta / labels: `text-gray-500`.

## 2. Game Accents (use sparingly)

| Game | Token | Hex | Tailwind |
| --- | --- | --- | --- |
| Minecraft | `--color-mc` | `#10b981` (emerald) | `text-mc`, `bg-mc`, `border-mc/30` |
| Palworld | `--color-palworld` | `#38bdf8` (sky) | `text-palworld`, `bg-palworld` |
| Rust | `--color-rust` | `#f97316` (orange) | `text-rust`, `bg-rust` |
| Valheim | `--color-valheim` | `#f59e0b` (amber) | `text-amber-400`, `bg-amber-500` |
| Project Zomboid | `--color-zomboid` | `#f43f5e` (rose) | `text-rose-400`, `bg-rose-500`, `border-rose-500/30` |

Accents are reserved for: game dots, section indicators, active/hover borders, icon hover tint, and small badges. Never use them as large background fills, page-wide gradients, or neon glows. Global brand chrome (header, wordmark, language switcher) stays neutral graphite.

## 3. Typography

Fonts are loaded via Google Fonts in `src/layouts/BaseLayout.astro`:

- **Space Grotesk** (500, 600, 700) — `font-display`: brand wordmark, page headings, section and card titles. Tight tracking (`tracking-tight` / `-0.02em` to `-0.03em`).
- **Inter** (400, 500, 600) — `font-sans`: body copy and UI controls.
- **JetBrains Mono** (400, 500) — `font-mono`: all numbers, ports, filenames, code blocks, and technical badges. Always pair numeric or technical values with `tabular-nums`.

Headings (`h1`–`h4`) and code elements inherit these families from base styles in `src/styles/global.css`.

## 4. Layout, Surface & Shape

- Content container: `mx-auto w-full max-w-6xl px-4` (shared by header, main, footer).
- Sticky glass header: `sticky top-0 z-40 border-b border-white/[0.10] bg-[#16181d]/85 backdrop-blur-md`.
- Panels and cards: `rounded-xl border border-white/[0.10] bg-panel`.
- Hover lift: `hover:-translate-y-0.5 hover:border-white/[0.18] hover:bg-surface/70` with a 200ms transition. Always respect reduced motion (`motion-reduce:transform-none`).
- Pills / quick-jump links and language switcher: `rounded-full` / `rounded-lg` segmented control.
- Code / output badges: `rounded-md border border-white/[0.10] bg-recessed px-2.5 py-1 font-mono text-[11px] tabular-nums`.
- Background grid utility: `.bg-tech-grid` renders faint 1px lines that fade out through a radial CSS mask. Place it on an `aria-hidden` absolutely positioned layer behind hero content.

## 5. Iconography

- Inline SVG only, `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.5"`, round caps and joins.
- Decorative icons are `aria-hidden="true"`; links always keep a visible text label.
- No emojis as UI icons.

## 6. Motion

- 150–200ms transitions for color, border, and small translates only.
- Disable transforms under `prefers-reduced-motion` (`motion-reduce:transform-none` and the CSS fallback in `global.css`).
- No bouncy, looping, or parallax effects.

## 7. Anti-Slop Rules

- NO purple/blue AI gradients.
- NO heavy neon drop shadows or glow effects.
- NO emojis as UI icons.
- NO generic `slate-950` backgrounds.
- NO new npm packages or CSS frameworks.
- NO custom CSS files beyond theme tokens, base styles, and utilities in `src/styles/global.css`.
- Every user-facing string lives in `src/i18n/en.json` and `src/i18n/ru.json` (both keys added together).
- Everything must stay readable and usable on mobile and desktop in dark mode.

## 8. Component Patterns

- **Header:** server-mark icon tile + Space Grotesk wordmark + `v1` mono tag, pill-highlighted active nav link, segmented `EN / RU` switcher. Wraps to a second row on mobile with horizontally scrollable nav.
- **Homepage hero:** `.bg-tech-grid` backdrop, mono eyebrow pill, tight display headline, short value prop, quick-jump pills for each game.
- **Game sections:** accent dot + Space Grotesk title + 1–2 line description, with a mono technical tag (`JAVA EDITION`, `DEDICATED`, `OXIDE / VANILLA`) aligned right.
- **Tool cards (bento directory):** inline SVG icon tile, Space Grotesk title, one-line concrete description, mono output badge (`server.properties`, `start.sh / docker`, `TCP :25565`, `PalWorldSettings.ini`, `server.cfg`), and an "open" cue. Multi-tool games use a 2-column card grid; single-tool games use a wide horizontal card.
- **Range sliders:** custom-styled in `global.css` — slim `#272b34` track (clearly visible on `#1e2128` cards), crisp light thumb, focus ring, and reduced-motion safe transitions.
- **Footer:** minimal, brand mark + `SrvCraft © 2026` on one side, links to every game on the other.
