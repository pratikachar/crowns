# Crowns & Cards — Progress Log

## Project Architecture Map

- `index.html` — game shell, all UI CSS. Contains the inline medieval loading screen markup/controller (instantly available before the bundle loads), PWA head metadata, and early `beforeinstallprompt` capture.
- `src/main.ts` — app bootstrap. Runs PWA init, preloads core art/fonts while driving the loader, then starts `CrownsAndCardsApp`; handles install prompt callback and install-state re-renders.
- `src/loader.ts` — preloads key artwork, faction flags/ships, and webfonts with a concurrency pool and progress callbacks. Failsafe timeouts prevent trapping the player.
- `src/pwa.ts` — service worker registration/update handling, install prompt state (`getPWAInstallState`), standalone detection, native install (`promptPWAInstall`), platform/browser detection for manual install help.
- `src/ui/uiManager.ts` — all screens/modals. Main menu now includes the gold `INSTALL APP` button (`✓ APP INSTALLED` when running installed/standalone) and a per-platform install help modal.
- `manifest.webmanifest` — full PWA manifest: standalone display, game metadata, 192/512 any + maskable icons, relative scope/start URL for GitHub Pages subpath hosting.
- `sw.js` — precache-first service worker (`crowns-cards-v1`) caching app shell + all 95 local assets (art, fonts, audio, icons) for full offline play; stale caches cleaned on activate.
- `assets/icons/` — generated PWA icons (`icon-192`, `icon-512`, maskable variants, `apple-touch-icon`, favicons).
- `scripts/generate-icons.ps1` — reproducible System.Drawing script that draws the crown/map icon set from `assets/menu_bg.png`.
- `dist/bundle.js` — built bundle with inline sourcemap.
- `src/engine/*`, `src/data/*`, `src/audio.ts`, `src/platform.ts`, `src/types.ts`, `src/ui/cardIcons.ts` — existing game logic/data/rendering (unchanged for this feature).

## Completed

- [x] Thematic medieval loader: animated crown crest, gold shimmer progress bar, percent readout, rotating gameplay tips, rotating status messages, reduced-motion + short-screen handling, 24s safety net.
- [x] Boot sequence preloads core images + fonts with smooth progress, minimum display time, and fail-safe finalize.
- [x] PWA manifest, icon set, Apple/mobile meta tags, favicon links.
- [x] Service worker with full asset precache, cache cleanup, navigation app-shell serving, offline fallback, and safe update activation (no mid-campaign reload).
- [x] Main menu `INSTALL APP` button: native install prompt when available, manual per-platform instructions otherwise, `APP INSTALLED` state when installed/standalone.
- [x] Build verified (`npx esbuild src/main.ts --bundle --outfile=dist/bundle.js --format=iife --target=es2020 --sourcemap=inline`).
- [x] Automated headless Chrome verification: loader renders, title menu renders with install button, manifest/icons 200, `Page.getInstallabilityErrors` empty, install prompt captured, SW controls page and caches 95 entries, full offline reload works (icons/flags served offline), mobile 390x844 title buttons fit viewport, no console errors or failed requests. Subpath hosting (`/crowns/`) verified offline too.
- [x] TypeScript check: only pre-existing `window.pillowfort` typing errors in `src/platform.ts`; new code clean.

## Active Issues / Notes

- None blocking.
- PWA cache version is `v1` in `sw.js`; bump `CACHE_VERSION` whenever shipped assets need to invalidate existing installs.

## Next Steps

- [x] Commit and push loader + PWA changes to `origin/main` (commit `7e63fe9`).
- [ ] Optional future polish: in-app "update available" prompt, app shortcuts in manifest, screenshots in manifest for richer install UI.
