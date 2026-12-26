import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/**
 * GitHub Pages cannot send headers, so the policy is a meta tag. Build only: the dev server needs inline scripts.
 * blob: carries glTF textures and decoder workers, wasm-unsafe-eval the mesh decoder, inline styles React's style prop.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self' mailto:",
].join("; ");

const csp: Plugin = {
  name: "csp-meta",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `$&\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
};

export default defineConfig({
  base: "/sanket-chauhan-portfolio/",
  plugins: [react(), csp],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  build: { target: "es2022", chunkSizeWarningLimit: 1400 },
  // Browser packages without Node entry points get bundled; React must stay the copy that renders.
  ssr: { external: ["react", "react-dom"], noExternal: true },
});
