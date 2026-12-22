// Register an AudioWorklet module from an in-memory source string.
//
// Both worklet sources (looper, KEYLOCK stretch) are imported `?raw` so no
// sibling file has to ship; the string is handed to `addModule` as a URL.
// Which URL *kind* works depends on where the page is running, and this was
// measured in real Chromium rather than assumed:
//
//   origin        blob: URL                         data: URL
//   file://       never (opaque origin → blob:null)  ok (needs script-src data:)
//   http(s)://    ok (needs script-src blob:)        ok (needs script-src data:)
//   wavecraft://  ok (standard+secure scheme)        ok
//
// Worklet module fetches are governed by CSP `script-src` — NOT `worker-src`,
// which only covers Worker / SharedWorker / ServiceWorker. `index.html` and
// `vite.config.js#CSP_CONTENT` therefore carry `script-src … blob: data:`;
// `test/csp.test.js` pins that.
//
// Strategy: on `file:` go straight to `data:` (blob can't work there); anywhere
// else try `blob:` first and fall back to `data:`. A blob URL is revoked as
// soon as `addModule` settles — the worklet code has been copied into the
// AudioWorkletGlobalScope by then.

function dataUrl(src) {
  return "data:text/javascript;charset=utf-8," + encodeURIComponent(src);
}

async function viaBlob(ctx, src) {
  const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
  try {
    await ctx.audioWorklet.addModule(url);
  } finally {
    try { URL.revokeObjectURL(url); } catch { /* noop */ }
  }
}

async function viaData(ctx, src) {
  await ctx.audioWorklet.addModule(dataUrl(src));
}

/** Which kinds to try, in order, for the page's protocol. Exported for tests. */
export function workletUrlOrder(protocol = globalThis.location?.protocol) {
  return protocol === "file:" ? ["data", "blob"] : ["blob", "data"];
}

/**
 * Register `src` with `ctx.audioWorklet`. Resolves once a module is
 * registered; rejects with the LAST failure if every kind fails.
 */
export async function registerWorkletSource(ctx, src, protocol) {
  if (!ctx?.audioWorklet?.addModule) throw new Error("AudioWorklet unavailable");
  let lastErr = null;
  for (const kind of workletUrlOrder(protocol)) {
    try {
      if (kind === "blob") await viaBlob(ctx, src);
      else await viaData(ctx, src);
      return kind;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("worklet registration failed");
}
