// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  server: { port: 5380, host: true },
  devToolbar: { enabled: false },
});
