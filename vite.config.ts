import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  devtools: {
    apply: "serve",
  },

  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  build: {
    chunkSizeWarningLimit: 750,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-post",
              priority: 30,
              test: /node_modules[\\/]three[\\/]examples[\\/]/,
            },
            {
              name: "three-core",
              priority: 25,
              test: /node_modules[\\/]three[\\/]/,
            },
            {
              name: "r3f-ecosystem",
              priority: 20,
              test: /node_modules[\\/](@react-three|three-stdlib)[\\/]/,
            },
            {
              name: "motion-ui",
              priority: 15,
              test: /node_modules[\\/](animejs|zustand|lucide-react)[\\/]/,
            },
            {
              name: "react-vendor",
              priority: 10,
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
});
