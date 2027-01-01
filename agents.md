# AGENTS.md — Strict Rules for AI Coding Agents

> Read `agents.local.md` (gitignored) for actual server connection details before deploying.
> Read `DESIGN.md` before any UI changes. Repo: `Sunty-PRO/srvcraft` (`origin/main`), site: https://srvcraft.pro. Respond to the owner in Russian, concise and to the point.

## 0. Hard Rules (non-negotiable)
- **1 task = 1 small step / strict scope.** Read and edit only the files/sections explicitly requested. Do NOT refactor unrelated files or touch other games.
- **No unrequested dependencies.** Do NOT install new npm packages unless explicitly instructed.
- **No invented facts.** Config keys, CLI flags, ports, defaults, file paths, archive names, and Docker env vars must be verified in this repo or official docs/sources. If unverified, mark `[UNVERIFIED]`. If a required file/schema is missing — report it, don't invent a parallel architecture.
- **No commits, push, or deploy without explicit owner request.** Before any commit check `git status` for unrelated/untracked diff noise.
- **Never touch `kenshi-beginner-quickstart.txt`** in the project root (untracked user file): do not edit, delete, or stage it unless the owner explicitly asks.
- **Ask/stop on ambiguity.**

## 1. Tech Stack & Architecture
- **Astro** (static generation) + **React** only for interactive islands (`client:load` or `client:visible`). TypeScript strict (no `any` unless unavoidable).
- **Tailwind CSS** only (tokens in `src/styles/global.css`). No custom CSS files unless explicitly requested.
- State sharing via URL search params / hash. No Redux/Zustand.
- EN + RU static portal for 9 dedicated game servers, served as Docker image `srvcraft-web` behind Caddy on a RU VPS. **No CMS, database, or auth.**

## 2. Directory & Content Map
- `src/pages/en/`, `src/pages/ru/` (and shared `[lang]` routes) — localized pages; `src/layouts/` — `BaseLayout` (SEO/head/header/footer); `src/components/` — Astro/React components.
- `src/data/games.ts` — register games and tools here so homepage, hubs, header switcher, and sub-nav update automatically.
- `src/schemas/` — JSON schemas for generators. `src/utils/` — pure TS calculation/generator logic (e.g. `kenshiConfigGenerator.ts`, `kenshiStartGenerator.ts`, `zomboidRamCalc.ts`, `valheimGenerator.ts`, `valheimDockerGenerator.ts`, `rustStartGenerator.ts`, `palworldDockerGenerator.ts`, `sevenDaysConfigGenerator.ts`, `enshroudedConfigGenerator.ts`, `vRisingConfigGenerator.ts`, `firewallPortPresets.ts` — verify actual paths via search before editing).
- **i18n:** `src/i18n/en.json` and `src/i18n/ru.json` — always add both keys together; no hardcoded UI strings.
- **Guides:**
  - registry: `src/data/guides.ts`;
  - content (EN + RU inside one `.ts`): `src/data/guideContent/*.ts` (`*-beginner-quickstart.ts` + main guides `01`/`02`/`03`);
  - downloadable files: `public/downloads/<game>/` — code blocks in quickstart guides (both EN and RU) must match the corresponding downloadable files **1:1**;
  - line endings (`.gitattributes`): in `public/downloads/**`, `*.bat` → **CRLF**, all others (`.sh`, `.yml`, `.json`, `.xml`, `.ini`, `.lua`, `.cfg`, `.properties`, …) → **LF**;
  - quickstart OS tabs: Enshrouded and V Rising → **Windows | Docker** only (no native Linux binary); other 7 games → **Windows | Docker | Linux**. Inactive panels stay in DOM with `hidden`.
- All tool pages must pass `isTool={true}` to `BaseLayout` and include `<FaqSection />` for JSON-LD.

## 3. SEO Rules (do NOT change without an explicit task)
- Do not change URLs, slugs, internal linking, or JSON-LD structure (`Article` + `BreadcrumbList`, no duplicate blocks).
- `meta description` and `summary`: **120–160 characters** (RU starts with a capital letter).

## 4. Verified Game Facts — Do Not Regress
Full verified baseline lives in local skill `srvcraft` (`references/game-facts.md`). Key rules to keep:
- **Kenshi (MeitouClient `VlcekM/MeitouClient`):** synced with v0.61.0 (protocol 166; server and clients must match); archives `Meitou-<ver>-win-x64.zip` / `-linux-x64.zip` (no `v`, no linux-arm64 zip/image); Docker tags `:<version>`+`:latest` (release) or `:nightly` (nightly, `:<version>` too); UDP 27015 (+opt TCP), RCON 27020, web admin 8080; `Update.exe` is Velopack, not server updater; don't hardcode version in `kenshi-beginner-quickstart.ts`. Keys: `allowClientMods` still absent; `localPatrols` default true (on/off JSON bool or string); `releaseNormalSeconds` 1–3600 default 30 (needs `releaseNormalSpeed` on and `--listen`); `hideSpeedVoters` JSON bool false default (Clans, `--listen` required); `discordUrl`/`kofiUrl` MOTD buttons (validated by `MotdLinks.cs`); `mute <player> [duration|0]` blocks text+voice; `ticketWebhook` PATCHes resolved ticket embed green (`?wait=true` auto); web admin 8 base tabs + `Hub` when `clanProgression`/`hubRestoration` on; `server.sqlite3` schema v4 (`players_seen`, `tickets.discord_message`).
- **Paper:** Paper 26.3 build 278, Java 25 (legacy 1.20–1.21.11 → Java 21); `white-list=true` is default; Compose `stop_grace_period: 90s`, `MEMORY: "6G"`, `MOTD`; Adoptium key path `/etc/apt/trusted.gpg.d/adoptium.gpg`.
- **7DTD:** V3.5.0 Stable, App 294420; pregen `Pregen06k01/06k02/08k01/08k02`; UDP 26900–26903 (never expose Telnet 8081); `stop_grace_period: 120s`, `16g`; `validate` can overwrite `serverconfig.xml`.
- **PZ:** Build 42.23, App 380870; public `legacy41` removed (only `legacy41backup` + `UseAtOwnRisk`); Docker `Renegade-Master/zomboid-dedicated-server` (UDP 16261–16262, RCON off).
- **Rust:** App 258550; set `RUST_SERVER_QUERYPORT=28017` (RCON is 28016 on `127.0.0.1`); "12 GB free RAM" wording (no hard `12g` cap).
- **Valheim:** App 896660; UDP 2456–2457 (2458 opt); canonical crossplay `CROSSPLAY: "true"` in `community-valheim-tools/valheim-server-docker` (no duplicate `-crossplay` in `SERVER_ARGS`); `start_my_server.bat/.sh`; saves `worlds_local/`, `-saveinterval 1800`.
- **Palworld:** v1.1.1, App 2394010; base 8211/udp; `thijsvanloef` regenerates INI from env (`DISABLE_GENERATE_SETTINGS: "true"` for manual); official `ghcr.io/pocketpairjp/palserver` needs `./helper.sh:/pal/helper.sh:ro`; `/v1/api/save` and `/stop` POST with empty body.
- **Enshrouded:** App 2278520, Windows binary only (`+@sSteamCmdForcePlatformType windows` on Linux SteamCMD), UDP 15637 only; `mornedhels/enshrouded-server` without `TZ`, `16g` limit; 1.0 keys (`bannedAccounts`, not `bans`).
- **V Rising:** 1.1.x Hot Fix 13, App 1829350, Windows binary only; `GameTimeModifiers.DayDurationInSeconds`, `ClanSize` 1–50, `stop_grace_period: 120s`; in `TrueOsiris/docker-vrising` keep `SERVERNAME` synced with JSON (`-serverName` overrides it).

## 5. Verification Before Finishing / Committing
- `npx astro check` and `npm run build` must pass with **0 errors**.
- `bash -n` on changed `.sh` files and bash code blocks; valid JSON/XML/YAML in touched files; line endings CRLF (`.bat`) / LF (others in `public/downloads/`).
- 1:1 match of changed quickstart code blocks (EN + RU) against `public/downloads/<game>/`.
- `dist/` checks: no broken internal links, valid JSON-LD without `Article`/`BreadcrumbList` duplicates, `meta description` 120–160 for changed/new pages.
- Dark-mode styling readable on mobile and desktop (see `DESIGN.md`).
- `git status` shows only intended changes (plus known untracked `kenshi-beginner-quickstart.txt` — leave it alone).

## 6. Tooling, MCP, and Plugins (local agent setup)
- `.mcp.json` in project root defines read-only HTTP MCP servers (no secrets): **`context7`** (`resolve-library-id`, `query-docs` — Astro/React/Tailwind docs) and **`deepwiki`** (`ask_wiki_question`, `read_wiki_structure`, `read_wiki_contents` — verify Docker image entrypoints/scripts and GitHub repos). They load in new sessions once the workspace is trusted.
- Official GitHub MCP access is via the installed `github` plugin (OAuth), if present. Local git HTTPS credentials from Windows Credential Manager work for `git push` and `api.github.com` (do not write tokens into files).
- Google Search Console read-only audits (and other pages needing the owner's browser login) go through the `kimi-webbridge` plugin (real browser session) when installed; never click reindex/request-indexing without explicit ask.

## 7. Deployment (only on explicit owner command)
- **VPS / Path / Key:** see `agents.local.md` (gitignored).
- **Deploy:** `cd <DEPLOY_DIR> && git pull --ff-only && docker compose up -d --build`, then verify the live site serves the new build.
- **IndexNow (post-deploy only):** only AFTER the updated site (with `public/<KEY>.txt`) is live on the VPS, run `npm run indexnow` (submits `dist/sitemap-0.xml` URLs to Yandex and Bing). Google does not support IndexNow — use `sitemap.xml` and Search Console.
- **Never modify `/etc/caddy/Caddyfile` or touch `drive.suntyhub.com` (port 3000)** during routine deploys.
