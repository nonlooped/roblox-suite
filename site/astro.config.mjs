import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://roblox.nonlooped.xyz",
  trailingSlash: "always",
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    resolve: { dedupe: ["react", "react-dom", "motion"] },
    build: { cssTarget: ["chrome123", "safari17.5", "firefox120"] },
  },
});
