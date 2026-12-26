# SrvCraft (srvcraft.pro) — Project Specification

## 1. Overview
SrvCraft is a fast, lightweight, bilingual (RU / EN) web hub of utilities and config generators for game server owners.
Core architectural principle: **one universal JSON-schema-driven config generator engine**. The UI is built once; new games are added by adding JSON schema files.

## 2. Target Games (Roadmap)
- **MVP (Phase 1):** Minecraft Java Edition
  1. RAM & CPU Calculator (Vanilla / Paper / Fabric / Forge + players + mods -> hardware recommendation).
  2. Universal Config Generator based on JSON schema (`server.properties`).
  3. JVM Flags Generator (Aikar's flags) + `docker-compose.yml` generator with Copy, Download, and Share URL (state encoded in URL query/hash).
  4. Online Server Status & Port Checker (separate micro-backend with strict rate-limiting and SSRF protection blocking private/local IPs).
- **Phase 2:** Palworld / Valheim, Rust, and fresh Steam co-op releases.

## 3. Tech Stack
- **Frontend & SEO:** Astro (static output) + React (interactive islands only) + TypeScript + Tailwind CSS.
- **Micro-backend (later phase):** Lightweight Node.js (Fastify) or Python (FastAPI) service in a separate Docker container for port/status checks only.
- **Deployment:** Self-hosted VPS, Docker Compose + Nginx + Let's Encrypt SSL.
- **Domain:** `https://srvcraft.pro`

## 4. Localization (i18n)
- Supported languages: Russian (`/ru/`) and English (`/en/`).
- Root `/` redirects or defaults cleanly to `/en/` (or language detection) with a visible RU/EN switcher in the header.
- All UI strings live in structured translation files (`src/i18n/en.json`, `src/i18n/ru.json`). No hardcoded user-facing text in components.

## 5. Design & UX
- Clean dark-mode-first UI (gamer/sysadmin aesthetic, high contrast, minimal visual noise).
- Fully responsive (desktop + mobile).
- Fast loading, zero bloat.