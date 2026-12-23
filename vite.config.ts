import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  base: "./",
  plugins: [
    vue(),
    {
      name: "abrir-pasta-dist",
      apply: "build",
      transformIndexHtml: {
        order: "post",
        handler: (html) =>
          html
            .replace(/type="module"\s+crossorigin/g, "defer")
            .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
      },
    },
  ],
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { output: { format: "iife", inlineDynamicImports: true } },
  },
});
