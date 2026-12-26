// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://srvcraft.pro',
  output: 'static',
  integrations: [
    react(),
    sitemap({
      filter: (page) => page !== 'https://srvcraft.pro/',
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', ru: 'ru' },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
