/* My Daily Compass service worker. Generated from tools/sw.template.js by tools/build.py.
   Scope: this folder only (./). Handles same-origin GET requests inside the scope;
   everything else passes through untouched. Stores no personal data. */
"use strict";
var VERSION = "1.0.0-names-b0b9ad54fa";
var CACHE = "daily-compass-" + VERSION;
var PREFIX = "daily-compass-";
var ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/compass.css",
  "js/app.js",
  "js/content.js",
  "js/theme-init.js",
  "data/devotionals.js",
  "data/framework.js",
  "data/pillars.js",
  "data/scripture.js",
  "fonts/cormorant-garamond-latin-500-italic.woff2",
  "fonts/cormorant-garamond-latin-500-normal.woff2",
  "fonts/cormorant-garamond-latin-600-italic.woff2",
  "fonts/cormorant-garamond-latin-600-normal.woff2",
  "img/compass.webp",
  "img/health-symbol.svg",
  "img/legacy-symbol.svg",
  "img/mountain-weekly.webp",
  "img/sunrise.webp",
  "img/valley-monthly.webp",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon.svg",
  "icons/maskable-512.png"
];
var SCOPE = self.registration.scope;

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS.map(function (a) { return new Request(a, { cache: "reload" }); }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  if (event.data === "skipWaiting") self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET" || req.url.indexOf(SCOPE) !== 0) return;
  if (req.mode === "navigate") {
    /* App shell: serve the cached page instantly (works offline); the cache is refreshed by version updates. */
    event.respondWith(caches.match("index.html", { cacheName: CACHE }).then(function (r) { return r || fetch(req); }));
    return;
  }
  event.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then(function (r) {
    return r || fetch(req);
  }));
});
