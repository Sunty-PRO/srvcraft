<div align="center">

<img src="public/logo.png" alt="SrvCraft" width="84" height="84" />

<h1>SrvCraft</h1>

<p><strong>Self-host your game server without the guesswork — calculators, config generators, and step-by-step guides.</strong></p>

[![Live Site](https://img.shields.io/badge/live-srvcraft.pro-10b981?style=flat-square)](https://srvcraft.pro)
![Astro](https://img.shields.io/badge/Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Games](https://img.shields.io/badge/games-5-f59e0b?style=flat-square)
![Tools](https://img.shields.io/badge/tools-23-38bdf8?style=flat-square)
![Guides](https://img.shields.io/badge/guides-15%20EN%20%2F%2015%20RU-f43f5e?style=flat-square)

**English** | [Русский](README.ru.md)

</div>

## Overview

**SrvCraft** is a bilingual (English / Russian) hub for self-hosting game servers. It brings together the tools you need to size a host, write a working config, and keep a server running: RAM and resource calculators, config and startup-script generators, port/flag helpers, and practical deployment guides.

Every generator keeps its state in the URL (search params / hash), so any configuration can be shared as a plain link — no account, no backend storage.

- English site: <https://srvcraft.pro/en/>
- Russian site: <https://srvcraft.pro/ru/>

## Supported Games & Tools

| Game | Key tools | Guides |
| --- | --- | --- |
| **Minecraft** (Java Edition) | 9 tools: RAM / CPU calculator, `server.properties` generator, `start.sh` / Docker start script, server status checker, MOTD generator, color codes (HEX / `&x` / MiniMessage), `whitelist.json` / `ops.json` generator, Paper optimizer, `/tellraw` / `/title` generator | 3 EN / 3 RU |
| **Valheim** | 4 tools: start script / Docker generator, `docker-compose.yml` generator, world modifiers (`-modifier` flags), RAM & network calculator | 3 EN / 3 RU |
| **Palworld** | 4 tools: `PalWorldSettings.ini` generator, `docker-compose.yml` generator, RCON / REST API command builder, RAM & restart calculator | 3 EN / 3 RU |
| **Project Zomboid** | 3 tools: `servertest.ini` generator, `SandboxVars.lua` generator, RAM & JSON (`ProjectZomboid64.json`) calculator | 3 EN / 3 RU |
| **Rust** | 3 tools: `server.cfg` generator, start script (`.sh` / `.bat`) generator, RAM & entities calculator | 3 EN / 3 RU |

**Totals:** 5 games, 23 tools (including 5 RAM calculators), and 15 guides published in both languages (30 localized pages). For every game the guides follow a three-step path: launch, configuration/performance, then administration/modding.

## Key Features

- **Bilingual EN/RU routing** — full `/en/` and `/ru/` sites with hreflang tags, localized strings in `src/i18n/`, and matching content in both languages.
- **Graphite / Wet Asphalt UI** — a dark, high-contrast design system with per-game accent colors, documented in [`DESIGN.md`](./DESIGN.md).
- **Fast static build with React islands** — Astro generates static HTML; React hydrates only interactive calculators and generators, so pages stay light.
- **SEO & WebP optimization** — semantic metadata, sitemap, JSON-LD FAQ schema on tool pages, and WebP game art.
- **Shareable configs** — generator output lives in the URL, so links reproduce the exact setup.

## Tech Stack

- **Astro** — static site generation and routing
- **React** — interactive islands only (`client:load` / `client:visible`)
- **TypeScript** — strict typing across pages, components, and utilities
- **Tailwind CSS** — styling and theme tokens
- **Nginx** — static hosting and `/api/` reverse proxy

## Local Development

Requires **Node.js 22+** and npm.

```bash
npm install          # install dependencies
npm run dev          # start the Astro dev server
npx astro check      # TypeScript / Astro diagnostics
npm run build        # production build -> dist/
```

## Project Structure

```
src/
  pages/             Localized EN/RU pages (tools, game hubs, guides)
  components/        Astro + React components (islands for interactive tools)
  data/              Game/tool registry, guides, hosting & support config
  layouts/           Shared layout (SEO meta, header, footer, analytics)
  schemas/           JSON schemas for config generators
  utils/             Pure calculation / generation / formatting logic
  i18n/              en.json, ru.json, and i18n helper
  styles/            Tailwind theme tokens and base styles
api/                 Small Node service for the server status check
nginx/default.conf   Static hosting + /api/ reverse proxy configuration
```

## Deployment

The site ships as a Dockerized stack: the built `dist/` folder is served by Nginx, and `/api/` is proxied to the API service according to [`nginx/default.conf`](./nginx/default.conf).

Host setup, deploy commands, and operational rules are documented in [`agents.md`](./agents.md). Real server addresses, SSH credentials, and keys are kept out of the repository and this README.

## Support & Contact

- **Support development:** [Boosty](https://boosty.to/srvcraft/donate)
- **Email:** [contact@srvcraft.pro](mailto:contact@srvcraft.pro)
