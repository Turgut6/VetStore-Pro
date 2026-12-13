import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    tailwind(),
    VitePWA({
      workbox: { globPatterns: ["**/*.{js,css,html,png,woff2}"] },
      registerType: "autoUpdate",
      manifest: {
        name: "VetStore Pro",
        short_name: "VetStore",
        theme_color: "#103330",
        background_color: "#ffffff",
        icons: [192, 512].map((n) => ({
          src: "/" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
    }),
  ],
};
