import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.env.PROD) {
  hydrateRoot(root, app);
  if ("serviceWorker" in navigator) addEventListener("load", startOffline, { once: true });
} else {
  createRoot(root).render(app);
}

function startOffline() {
  const { serviceWorker } = navigator;
  if (!serviceWorker.controller) {
    // First visit: files loaded before the worker took over go through it once, so they are stored too.
    serviceWorker.addEventListener("controllerchange", () => {
      for (const { name } of performance.getEntriesByType("resource")) {
        if (/\/(assets|fonts|models|stills)\//.test(name) && name.startsWith(location.origin)) fetch(name).catch(() => {});
      }
    }, { once: true });
  }
  serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`)
    .catch((error: unknown) => console.warn("Offline copy is off", error));
}
