import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Vercel sets this at build time: the vercel.app address, or the custom domain once one is added.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export default defineConfig({
  site: host ? `https://${host}` : 'http://localhost:4321',
  adapter: vercel(),
});
