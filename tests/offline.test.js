"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { precacheUrls } = require("../scripts/build-site.js");

(async () => {
  const events = {};
  const stores = new Map();
  let claimed = false;
  const root = path.join(__dirname, "..");
  const cache = {
    addAll: async (requests) => {
      for (const request of requests) {
        // Precache must bypass the HTTP cache (no mixed versions).
        assert.equal(request.cache, "reload");
        const url = request.url;
        assert.ok(
          fs.existsSync(path.join(root, url === "./" ? "index.html" : url)),
          url,
        );
        stores.set(url, { cached: url });
      }
    },
    put: async (request, response) => stores.set(request.url, response),
  };
  let deleted;
  // The current cache name comes from the worker, so bumping it needs no edit here.
  const current = /CACHE_VERSION = "([^"]+)"/.exec(
    fs.readFileSync(path.join(root, "service-worker.js"), "utf8"),
  )[1];
  const caches = {
    open: async () => cache,
    keys: async () => ["tablas-del-tesoro-v1", current],
    delete: async (key) => {
      deleted = key;
    },
    match: async (request) =>
      stores.get(typeof request === "string" ? request : request.url),
  };
  let offline = false;
  const context = {
    URL,
    Request: class {
      constructor(url, init) {
        this.url = url;
        this.cache = init && init.cache;
      }
    },
    Promise,
    caches,
    fetch: async () => {
      if (offline) throw Error("offline");
      return {
        status: 200,
        type: "basic",
        clone() {
          return this;
        },
      };
    },
    self: {
      location: { origin: "https://example.test" },
      addEventListener: (name, handler) => {
        events[name] = handler;
      },
      skipWaiting: async () => {},
      clients: {
        claim: async () => {
          claimed = true;
        },
      },
    },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, "service-worker.js"), "utf8"),
    context,
  );
  let pending;
  events.install({
    waitUntil: (promise) => {
      pending = promise;
    },
  });
  await pending;
  const listed = precacheUrls(
    fs.readFileSync(path.join(root, "service-worker.js"), "utf8"),
  );
  for (const file of [
    "./theme.css",
    "./home.css",
    "./game.css",
    "./fonts/nunito-latin-800-normal.woff2",
    "./fonts/nunito-latin-900-normal.woff2",
  ])
    assert.ok(listed.includes(file), file + " is precached");
  // Everything PRECACHE_URLS lists is cached on install (no hard-coded count).
  assert.equal(
    stores.size,
    precacheUrls(fs.readFileSync(path.join(root, "service-worker.js"), "utf8"))
      .length,
  );
  events.activate({
    waitUntil: (promise) => {
      pending = promise;
    },
  });
  await pending;
  assert.equal(deleted, "tablas-del-tesoro-v1");
  assert.ok(claimed);
  let response;
  const request = {
    method: "GET",
    url: "https://example.test/app.js",
    mode: "same-origin",
  };
  events.fetch({
    request,
    respondWith: (promise) => {
      response = promise;
    },
  });
  assert.equal((await response).status, 200);
  await new Promise((resolve) => setImmediate(resolve));
  offline = true;
  events.fetch({
    request,
    respondWith: (promise) => {
      response = promise;
    },
  });
  assert.equal((await response).status, 200);
  events.fetch({
    request: {
      ...request,
      url: "https://example.test/new-route",
      mode: "navigate",
    },
    respondWith: (promise) => {
      response = promise;
    },
  });
  assert.equal((await response).cached, "./index.html");
  for (const ignored of [
    { ...request, method: "POST" },
    { ...request, url: "https://other.test/" },
  ])
    events.fetch({
      request: ignored,
      respondWith: () => {
        throw Error("must ignore");
      },
    });
  console.log(
    "Offline tests passed: assets, upgrade, cache fallback, navigation, request isolation.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
