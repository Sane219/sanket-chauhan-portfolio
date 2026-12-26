// Runs after both Vite builds: writes the rendered page into dist/index.html and finishes dist/sw.js.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { projects } from "../src/content/projects.ts";
import App from "../node_modules/.prerender/App.js";

const BASE = "/sanket-chauhan-portfolio/";

/** A build that changed its template must fail here, not ship half finished. */
function fill(text, marker, value) {
  if (!text.includes(marker)) throw new Error(`Marker ${marker} is missing`);
  return text.replace(marker, () => value);
}

const body = renderToString(createElement(App));
const facts = ["<h1", "mailto:", ...projects.map((p) => p.title)];
const missing = facts.filter((fact) => !body.includes(fact));
if (missing.length) throw new Error(`Prerendered page lacks: ${missing.join(", ")}`);
if (/opacity:0[;"]/.test(body)) console.warn("Prerendered page has text or boxes at opacity 0; they stay hidden without JavaScript");

const html = fill(readFileSync("dist/index.html", "utf8"), "<!--app-->", body);
writeFileSync("dist/index.html", html);

const shell = new Set([BASE]);
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^(assets|fonts)\/|^favicon/.test(url.slice(BASE.length)) && url.startsWith(BASE)) shell.add(url);
}
const hash = createHash("sha256");
for (const file of readdirSync("dist", { recursive: true, withFileTypes: true }).filter((f) => f.isFile())) {
  hash.update(file.name).update(readFileSync(`${file.parentPath}/${file.name}`));
}
const worker = fill(readFileSync("dist/sw.js", "utf8"), "__BUILD__", hash.digest("hex").slice(0, 12));
writeFileSync("dist/sw.js", fill(worker, '["__SHELL__"]', JSON.stringify([...shell])));
console.log(`Prerendered ${body.length} bytes; the service worker stores ${shell.size} shell files`);
