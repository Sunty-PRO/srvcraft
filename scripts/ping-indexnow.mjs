#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const HOST = 'srvcraft.pro';
const KEY = '1d873aeff79f4d772ce2d7733d9db93b';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const SITEMAP_PATH = fileURLToPath(new URL('../dist/sitemap-0.xml', import.meta.url));

async function loadUrlsFromSitemap() {
  const xml = await readFile(SITEMAP_PATH, 'utf8');
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1].trim());
}

const cliUrls = process.argv.slice(2).filter(Boolean);
const urlList = [...new Set(cliUrls.length > 0 ? cliUrls : await loadUrlsFromSitemap())];

if (urlList.length === 0) {
  console.error(`No URLs found to submit. Provide URLs as arguments or build first so ${SITEMAP_PATH} exists.`);
  process.exit(1);
}

const response = await fetch(INDEXNOW_ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  }),
});

console.log(`IndexNow: submitted ${urlList.length} URL(s) — HTTP ${response.status} ${response.statusText}`);

if (response.status === 200 || response.status === 202) {
  console.log('IndexNow submission accepted.');
} else {
  const body = await response.text().catch(() => '');
  console.error(`IndexNow submission failed.${body ? ` Response: ${body}` : ''}`);
  process.exitCode = 1;
}
