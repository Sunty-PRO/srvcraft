# SrvCraft — srvcraft.pro

Bilingual (EN / RU) game server administration hub: calculators, config generators, and step-by-step guides for self-hosted game servers. Built with **Astro** (static generation) + **React** (interactive islands only) + **TypeScript** + **Tailwind CSS**, using the **Graphite / Wet Asphalt** design system documented in [`DESIGN.md`](./DESIGN.md).

> **RU (кратко):** SrvCraft — двуязычный (EN/RU) портал для администрирования игровых серверов: калькуляторы RAM/CPU, генераторы конфигов, Docker/systemd-скриптов и гайды по запуску. Стек: Astro + React-острова + TypeScript + Tailwind, тёмная тема Graphite / Wet Asphalt.

## Coverage

- **5 game hubs:** Minecraft (Java Edition), Valheim, Palworld, Project Zomboid, Rust
- **23 tools**, including **5 RAM calculators** (one per game)
  - Minecraft: RAM calculator, `server.properties`, start script, server status, MOTD generator, color codes, whitelist/ops generator, Paper optimizer, `/tellraw` generator
  - Valheim: start generator, `docker-compose.yml`, world modifiers, RAM & network calculator
  - Palworld: `PalWorldSettings.ini`, `docker-compose.yml`, RCON/REST builder, RAM & restart calculator
  - Project Zomboid: `servertest.ini`, `SandboxVars.lua`, RAM & JSON calculator
  - Rust: `server.cfg`, start script, RAM & entities calculator
- **15 guides** — 3 per game (launch → configuration/performance → administration/modding), published in both languages = **30 localized pages** (`/en/...` and `/ru/...`)
- **Localized routing & SEO:** `/en/` and `/ru/` pages, hreflang, sitemap, JSON-LD FAQ schema on tool pages

Most generators encode their state in URL search params / hash so configurations are shareable without a backend. All user-facing strings live in `src/i18n/en.json` and `src/i18n/ru.json`.

## Monetization & Analytics

- **Hosting partner recommendations** (`src/data/hostingPartners.ts`) — contextual partner cards on RAM calculators, tool footers, and guide footers. Outbound clicks are tracked with the `hosting_cta_click` goal.
- **Boosty support** (`src/data/support.ts`) — optional donation CTA in the footer and on tool pages, tracked with `donate_cta_click`.
- **Tool usage events** — copy and download actions emit `tool_copy` and `tool_download` goals via `src/utils/analytics.ts` (Yandex Metrika).
- **Public server status API** (`api/`) — small Node service behind `/api/`, with rate limiting and SSRF protection (`ssrfGuard.js`) for the Minecraft server status tool.

Partner referral links and the Metrika counter ID are intentionally public; no private credentials, tokens, or `.env` files are committed.

## Local Development

Requirements: Node.js 22+ (matches the Docker build image) and npm.

```bash
npm install          # or npm ci
npm run dev          # Astro dev server
npx astro check      # TypeScript / Astro diagnostics
npm run build        # static production build -> dist/
npm run preview      # preview the production build
```

Useful scripts from `package.json`: `npm run check` (alias for `astro check`).

## Project Structure

```
src/
  pages/en|ru/        Localized tool, hub, and guide pages
  components/         Astro + React islands (generators, calculators, UI)
  data/               Game/tool registry, guides, hosting & support config
  schemas/            JSON schemas for config generators
  utils/              Pure calculation / generation / formatting logic
  i18n/               en.json, ru.json, i18n helper
  layouts/            BaseLayout (SEO meta, header, footer, analytics)
  styles/global.css   Tailwind theme tokens, base styles, utilities
api/                  Node microservice for server status / ping
nginx/default.conf    Static site + /api reverse proxy config
```

## Deployment

- Container stack: `Dockerfile` builds the static site into Nginx; `docker-compose.yml` runs `web` (Nginx + built `dist/`) and `api` behind `nginx/default.conf` (proxying `/api/` to the API service on port 3001).
- Production host setup, deploy commands, and operational rules are documented in [`agents.md`](./agents.md).
- Deployment credentials, host addresses, SSH keys, and server paths are kept out of this README and out of version control.

See [`DESIGN.md`](./DESIGN.md) for the palette, typography, component patterns, and UI rules.
