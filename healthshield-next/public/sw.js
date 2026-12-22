// Lightweight offline-safe Service Worker for AarogyaMax Capital PWA
const CACHE_NAME = "aarogyamax-v2";
const SHELL_ASSETS = [
  "/",
  "/classic.html",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.json",
  "/health-plans.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Never cache live API routes
  if (url.pathname.startsWith("/api/") || url.pathname === "/og") return;

  const isHtmlNav = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  event.respondWith(
    fetch(isHtmlNav ? new Request(req, { cache: "no-store" }) : req)
      .then((res) => {
        if (res && res.ok && url.origin === self.location.origin && !isHtmlNav) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("/")))
  );
});
