import { build } from "esbuild";
import { copyFile } from "node:fs/promises";
await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  jsx: "automatic",
  minify: true,
  format: "iife",
  target: ["es2020"],
  outfile: "../site/clube.js",
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "eof",
});
await copyFile("src/globals.css", "../site/clube.css");
