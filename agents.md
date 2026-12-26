# AGENTS.md — Strict Rules for AI Coding Agents

> Read `agents.local.md` (gitignored) for actual server connection details before deploying.

## 0. Design System
- **Read DESIGN.md before any UI changes.** It defines the palette, game accents, typography, iconography, component patterns, and anti-slop rules.

## 1. Core Workflow Rules
- **1 task = 1 small step.** Only modify or create the exact files requested in the current prompt. Do NOT refactor unrelated files.
- **No unrequested dependencies.** Do NOT install new npm packages unless explicitly instructed in the prompt.
- **Ask or stop on ambiguity.** If a required file or schema is missing, report it instead of inventing a parallel architecture.

## 2. Tech Stack Constraints
- Framework: **Astro** (static site generation) + **React** (only for interactive islands with `client:load` or `client:visible`).
- Language: **TypeScript** (strict mode, no `any` unless unavoidable).
- Styling: **Tailwind CSS** only. Do NOT write custom CSS files unless explicitly requested for global theme tokens.
- State sharing: Use URL search params / hash for shareable generator configs. No heavy state managers (no Redux, no Zustand).

## 3. Directory Structure
- `src/pages/en/` and `src/pages/ru/` — localized Astro pages.
- `src/layouts/` — shared page layouts (head, SEO meta, header, footer).
- `src/components/` — reusable Astro and React components.
- `src/styles/global.css` — Tailwind theme tokens, base styles, `.bg-tech-grid`, slider styling (see `DESIGN.md`).
- All new tool pages must pass `isTool={true}` to `BaseLayout` and include `<FaqSection />` so JSON-LD structured data is generated automatically.
- `src/schemas/` — JSON schemas for game config generators (e.g., `minecraft-server-properties.json`).
- Register new games and tools in `src/data/games.ts` so the homepage portal, game hubs, header game switcher, and contextual sub-nav update automatically.
- `src/i18n/` — `en.json`, `ru.json`, and small i18n helper.
- `src/utils/` — pure TypeScript calculation/formatting logic (easy to test, separated from UI).

## 4. Code Quality & Verification
- Every user-facing string must come from `src/i18n/` (both `en` and `ru` keys must be added together).
- Always keep dark-mode styling clean and readable on both mobile and desktop.
- Before finishing any task, ensure TypeScript compiles cleanly and `npm run build` succeeds with zero errors.

## 5. Deployment
- **VPS:** `<SSH_USER>@<VPS_IP>` (SSH key: `<SSH_KEY_PATH>` in the project root, gitignored).
- **Path:** `<DEPLOY_DIR>`, configured with a read-only GitHub Deploy Key via the `github-srvcraft` SSH host alias.
- **Deploy:** `cd <DEPLOY_DIR> && git pull --ff-only && docker compose up -d --build`
- **IndexNow (optional post-deploy):** after the updated site with `public/<KEY>.txt` is live on the VPS, run `npm run indexnow` to submit `dist/sitemap-0.xml` URLs to Yandex and Bing. Only run it AFTER the deploy is live.
- Never modify `/etc/caddy/Caddyfile` or touch `drive.suntyhub.com` (port 3000) during routine deploys.
