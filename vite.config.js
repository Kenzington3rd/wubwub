import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { transform } from "esbuild";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { viteSingleFile } from "vite-plugin-singlefile";

// Two build modes:
//   default → multi-file static site + PWA (precached for offline)
//   --mode single → one self-contained index.html (no SW), for max portability

// The Content-Security-Policy declared in index.html is currently stripped
// from the built HTML by the PWA / singlefile post-processing pipeline. Keep
// the canonical CSP string here and re-inject it into the final HTML via a
// `transformIndexHtml` hook that runs in the `post` slot (after every other
// plugin). Single source of truth for both build modes — and any future
// tightening only has to change once.
const CSP_CONTENT =
  "default-src 'self'; " +
  // `blob: data:` are REQUIRED on script-src: AudioWorklet modules load
  // through it. `file://` (the single-file build) can only load a `data:`
  // worklet URL; http(s) and the desktop scheme load `blob:`. Dropping either
  // silently disables the looper and KEYLOCK in that build mode.
  "script-src 'self' 'unsafe-inline' blob: data:; " +
  "style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob:; " +
  "font-src 'self' data:; " +
  "media-src 'self' blob:; " +
  // `worker-src 'self' blob:` covers Worker / SharedWorker / ServiceWorker.
  // NOTE: AudioWorklet module fetches are governed by `script-src`, not this
  // directive — which is why `script-src` above carries `blob: data:` (the
  // looper + KEYLOCK worklets are registered from in-memory sources; see
  // src/worklets/registerWorklet.js for the measured origin × URL matrix).
  "worker-src 'self' blob:; " +
  "connect-src 'none'; " +
  "frame-src 'none'; " +
  "form-action 'none'; " +
  "object-src 'none'; " +
  "base-uri 'self';";

const PERMISSIONS_POLICY =
  "geolocation=(), camera=(), microphone=(self), interest-cohort=(), " +
  "browsing-topics=(), payment=(), usb=(), serial=(), bluetooth=(), hid=()";

/**
 * Vite plugin: re-inject the CSP + Permissions-Policy <meta> tags into the
 * built index.html. Both VitePWA (when it rewrites <head> for the SW registration)
 * and viteSingleFile (when it inlines + reorders) have a tendency to drop
 * the meta tags between the parser and the emit step. We run in the `post`
 * slot so we run after them and our additions survive.
 *
 * In `single` mode it ALSO rewrites the `apple-touch-icon` href to a
 * `data:image/png;base64,…` URI. The single-file artifact is supposed to
 * be a self-contained `index.html` you can carry on a thumb drive; an
 * external `./icons/icon-192.png` reference breaks that promise from
 * `file://`. The multi-file PWA build leaves the link untouched (it's a
 * real sibling there).
 */
function reinjectSecurityMeta({ isSingle, projectRoot } = {}) {
  const cspTag = `<meta http-equiv="Content-Security-Policy" content="${CSP_CONTENT}">`;
  const permTag = `<meta http-equiv="Permissions-Policy" content="${PERMISSIONS_POLICY}">`;
  return {
    name: "wavecraft:reinject-security-meta",
    enforce: "post",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        let out = html;
        if (!/http-equiv=["']Content-Security-Policy["']/i.test(out)) {
          out = out.replace(/<head([^>]*)>/i, (m) => `${m}\n    ${cspTag}`);
        }
        if (!/http-equiv=["']Permissions-Policy["']/i.test(out)) {
          out = out.replace(/<head([^>]*)>/i, (m) => `${m}\n    ${permTag}`);
        }
        if (isSingle) {
          // Inline apple-touch-icon as a data: URI so the single-file
          // artifact has zero external fetches when opened over file://.
          const iconPath = resolve(
            projectRoot || process.cwd(),
            "public/icons/icon-192.png",
          );
          try {
            const b64 = readFileSync(iconPath).toString("base64");
            const dataUri = `data:image/png;base64,${b64}`;
            out = out.replace(
              /<link\s+rel=["']apple-touch-icon["'][^>]*>/i,
              `<link rel="apple-touch-icon" href="${dataUri}" />`,
            );
          } catch (err) {
            this.warn?.(
              `wavecraft: failed to inline apple-touch-icon (${err.message}); ` +
                `single-file artifact will reference an external icon.`,
            );
          }
        }
        return out;
      },
    },
  };
}

/**
 * Vite plugin: minify `src/worklets/*.js?raw` imports at build time.
 *
 * Worklets are imported as `?raw` strings and registered via a Blob URL, so
 * without this they ship verbatim (comments and all) inside the main chunk.
 * Only the string content shrinks — the `?raw` + Blob-URL contract is
 * unchanged. Full minify is safe: processor names are string literals, and
 * `class X extends AudioWorkletProcessor` references a worklet-scope global
 * that esbuild leaves alone. `apply: "build"` keeps dev/vitest on raw source.
 */
function minifyRawWorklets() {
  const RE = /[\\/]src[\\/]worklets[\\/][^\\/?]+\.js\?raw$/;
  return {
    name: "wavecraft:minify-raw-worklets",
    apply: "build",
    enforce: "pre",
    async load(id) {
      if (!RE.test(id)) return null;
      const file = id.slice(0, -"?raw".length);
      this.addWatchFile(file);
      const { code } = await transform(readFileSync(file, "utf8"), {
        minify: true,
        target: "es2020",
        legalComments: "none",
      });
      return `export default ${JSON.stringify(code)};`;
    },
  };
}

export default defineConfig(({ mode }) => {
  const isSingle = mode === "single";
  const projectRoot = process.cwd();

  return {
    base: "./",
    plugins: [
      minifyRawWorklets(),
      react(),
      isSingle
        ? viteSingleFile({
            removeViteModuleLoader: true,
          })
        : VitePWA({
            registerType: "autoUpdate",
            // Worklet is no longer shipped as a sibling — it's imported as a
            // raw string in src/App.jsx and registered via a Blob URL. Fonts
            // ditto via src/fonts/index.js (`?url` import).
            includeAssets: [
              "icons/icon.svg",
              "icons/icon-192.png",
              "icons/icon-512.png",
            ],
            manifest: {
              name: "WAVECRAFT",
              short_name: "WAVECRAFT",
              description:
                "Free, local-only DJ mixing app. No accounts, no telemetry.",
              theme_color: "#070a14",
              background_color: "#070a14",
              display: "standalone",
              start_url: ".",
              icons: [
                {
                  src: "icons/icon.svg",
                  sizes: "any",
                  type: "image/svg+xml",
                  purpose: "any",
                },
                // iOS Safari ignores SVG icons for Add-to-Home-Screen. Ship
                // PNGs at the two sizes the spec specifically calls out so
                // a fresh install gets a real tile instead of a blank one.
                {
                  src: "icons/icon-192.png",
                  sizes: "192x192",
                  type: "image/png",
                  purpose: "any",
                },
                {
                  src: "icons/icon-512.png",
                  sizes: "512x512",
                  type: "image/png",
                  purpose: "any maskable",
                },
              ],
            },
            workbox: {
              globPatterns: ["**/*.{js,css,html,woff2,svg,png,ico}"],
              // Strictly local: never fall through to network for missing assets.
              navigateFallback: "index.html",
              runtimeCaching: [],
            },
          }),
      reinjectSecurityMeta({ isSingle, projectRoot }),
    ],
    build: {
      target: "es2020",
      cssCodeSplit: false,
      reportCompressedSize: true,
      assetsInlineLimit: isSingle ? 100000 : 4096,
    },
    server: {
      port: 5173,
      strictPort: false,
      open: false,
    },
  };
});
