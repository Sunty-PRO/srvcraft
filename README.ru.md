<div align="center">

<img src="public/logo.png" alt="SrvCraft" width="84" height="84" />

<h1>SrvCraft</h1>

<p><strong>Поднимите игровой сервер сами — без догадок: калькуляторы, генераторы конфигов и пошаговые гайды.</strong></p>

[![Сайт](https://img.shields.io/badge/live-srvcraft.pro-10b981?style=flat-square)](https://srvcraft.pro)
![Astro](https://img.shields.io/badge/Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Игры](https://img.shields.io/badge/games-5-f59e0b?style=flat-square)
![Инструменты](https://img.shields.io/badge/tools-23-38bdf8?style=flat-square)
![Гайды](https://img.shields.io/badge/guides-15%20EN%20%2F%2015%20RU-f43f5e?style=flat-square)

[English](README.md) | **Русский**

</div>

## О проекте

**SrvCraft** — двуязычный (EN / RU) портал для самостоятельного хостинга игровых серверов. Здесь собрано всё, что нужно, чтобы подобрать железо, написать рабочий конфиг и поддерживать сервер в работе: калькуляторы RAM и ресурсов, генераторы конфигов и скриптов запуска, инструменты для портов и флагов, а также практические гайды по развёртыванию.

Каждый генератор хранит состояние прямо в URL (search params / hash), поэтому любой конфиг можно передать обычной ссылкой — без регистрации и без хранения на сервере.

- Английская версия: <https://srvcraft.pro/en/>
- Русская версия: <https://srvcraft.pro/ru/>

## Игры и инструменты

| Игра | Ключевые инструменты | Гайды |
| --- | --- | --- |
| **Minecraft** (Java Edition) | 9 инструментов: калькулятор RAM / CPU, генератор `server.properties`, скрипт запуска `start.sh` / Docker, проверка статуса сервера, генератор MOTD, коды цветов (HEX / `&x` / MiniMessage), генератор `whitelist.json` / `ops.json`, оптимизатор Paper, генератор `/tellraw` / `/title` | 3 EN / 3 RU |
| **Valheim** | 4 инструмента: генератор скрипта запуска / Docker, генератор `docker-compose.yml`, модификаторы мира (флаги `-modifier`), калькулятор RAM и сети | 3 EN / 3 RU |
| **Palworld** | 4 инструмента: генератор `PalWorldSettings.ini`, генератор `docker-compose.yml`, конструктор команд RCON / REST API, калькулятор RAM и перезапусков | 3 EN / 3 RU |
| **Project Zomboid** | 3 инструмента: генератор `servertest.ini`, генератор `SandboxVars.lua`, калькулятор RAM и JSON (`ProjectZomboid64.json`) | 3 EN / 3 RU |
| **Rust** | 3 инструмента: генератор `server.cfg`, генератор скрипта запуска (`.sh` / `.bat`), калькулятор RAM и энтити | 3 EN / 3 RU |

**Итого:** 5 игр, 23 инструмента (включая 5 калькуляторов RAM) и 15 гайдов на двух языках (30 локализованных страниц). Для каждой игры гайды выстроены в три шага: запуск, настройка и производительность, затем администрирование и моды.

## Ключевые особенности

- **Двуязычная маршрутизация EN/RU** — полноценные разделы `/en/` и `/ru/` с тегами hreflang, локализованными строками в `src/i18n/` и одинаковым набором материалов на обоих языках.
- **Интерфейс Graphite / Wet Asphalt** — тёмная контрастная дизайн-система с акцентным цветом для каждой игры, описанная в [`DESIGN.md`](./DESIGN.md).
- **Быстрая статическая сборка с React-островами** — Astro генерирует статический HTML, а React оживляет только интерактивные калькуляторы и генераторы, поэтому страницы остаются лёгкими.
- **SEO и оптимизация WebP** — семантические метаданные, sitemap, JSON-LD-разметка FAQ на страницах инструментов и игровые баннеры в WebP.
- **Конфигами можно делиться** — состояние генератора хранится в URL, так что ссылка точно воспроизводит нужную настройку.

## Стек технологий

- **Astro** — статическая генерация и маршрутизация
- **React** — только для интерактивных островов (`client:load` / `client:visible`)
- **TypeScript** — строгая типизация страниц, компонентов и утилит
- **Tailwind CSS** — стили и токены темы
- **Nginx** — раздача статики и обратный прокси для `/api/`

## Локальный запуск

Потребуются **Node.js 22+** и npm.

```bash
npm install          # установить зависимости
npm run dev          # запустить dev-сервер Astro
npx astro check      # диагностика TypeScript / Astro
npm run build        # production-сборка -> dist/
```

## Структура проекта

```
src/
  pages/             Локализованные EN/RU страницы (инструменты, хабы игр, гайды)
  components/        Astro- и React-компоненты (острова для интерактивных инструментов)
  data/              Реестр игр и инструментов, гайды, конфиги хостинга и поддержки
  layouts/           Общий лейаут (SEO-мета, шапка, подвал, аналитика)
  schemas/           JSON-схемы для генераторов конфигов
  utils/             Чистая логика расчётов, генерации и форматирования
  i18n/              en.json, ru.json и i18n-хелпер
  styles/            Токены темы Tailwind и базовые стили
api/                 Небольшой Node-сервис для проверки статуса серверов
nginx/default.conf   Конфигурация раздачи статики и обратного прокси /api/
```

## Деплой

Сайт поставляется как Docker-стек: собранная папка `dist/` раздаётся через Nginx, а запросы `/api/` проксируются к API-сервису согласно [`nginx/default.conf`](./nginx/default.conf).

Настройка сервера, команды деплоя и правила эксплуатации описаны в [`agents.md`](./agents.md). Реальные адреса сервера, SSH-доступы и ключи не хранятся в репозитории и в этом README.

## Поддержка и контакты

- **Поддержать проект:** [Boosty](https://boosty.to/srvcraft/donate)
- **Email:** [contact@srvcraft.pro](mailto:contact@srvcraft.pro)
