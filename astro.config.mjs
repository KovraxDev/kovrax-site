// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Static output only: every page is a plain cached file on Vercel. GitHub data is fetched at build time (M2).
export default defineConfig({
  output: 'static',
  integrations: [react()],
  build: { inlineStylesheets: 'auto' },
});
