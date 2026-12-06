// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://roblox.nonlooped.xyz",
  base: "/",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  vite: {
    ssr: {
      // Native module used to render social cards at build time.
      external: ["@resvg/resvg-js"],
    },
  },
  devToolbar: {
    enabled: false,
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith("/404/"),
    }),
  ],
});
