export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export type PWAInstallPlatform = 'ios' | 'android' | 'desktop' | 'other';
export type PWABrowser = 'chrome' | 'edge' | 'firefox' | 'safari' | 'samsung' | 'other';
export type PWAInstallOutcome = 'accepted' | 'dismissed' | 'unavailable';

export interface PWAInstallState {
  canInstall: boolean;
  installed: boolean;
  platform: PWAInstallPlatform;
  browser: PWABrowser;
}

declare global {
  interface Window {
    __crownsDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

let acceptedInstall = false;
let pwaInitialized = false;

function matchesDisplayMode(query: string): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  if (document.referrer && document.referrer.startsWith('android-app://')) return true;
  return (
    matchesDisplayMode('(display-mode: standalone)') ||
    matchesDisplayMode('(display-mode: minimal-ui)') ||
    matchesDisplayMode('(display-mode: fullscreen)') ||
    matchesDisplayMode('(display-mode: window-controls-overlay)')
  );
}

function detectPlatform(): PWAInstallPlatform {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return 'desktop';
  return 'other';
}

function detectBrowser(): PWABrowser {
  const ua = navigator.userAgent || '';
  if (/SamsungBrowser/i.test(ua)) return 'samsung';
  if (/Edg(e|A|iOS)?\//i.test(ua)) return 'edge';
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
  if (/Chrome|CriOS/i.test(ua)) return 'chrome';
  if (/Safari/i.test(ua)) return 'safari';
  return 'other';
}

export function getPWAInstallState(): PWAInstallState {
  const installed = acceptedInstall || isStandaloneDisplayMode();
  const canInstall = !installed && Boolean(window.__crownsDeferredPrompt);
  return {
    canInstall,
    installed,
    platform: detectPlatform(),
    browser: detectBrowser(),
  };
}

function emitInstallChanged(): void {
  window.dispatchEvent(new Event('crowns:install-changed'));
}

export async function promptPWAInstall(): Promise<PWAInstallOutcome> {
  const promptEvent = window.__crownsDeferredPrompt;
  if (!promptEvent) return 'unavailable';
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    window.__crownsDeferredPrompt = null;
    if (choice.outcome === 'accepted') {
      acceptedInstall = true;
    }
    emitInstallChanged();
    return choice.outcome;
  } catch {
    window.__crownsDeferredPrompt = null;
    emitInstallChanged();
    return 'unavailable';
  }
}

function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return;
  if (!window.isSecureContext) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // First install (no previous controller) needs no reload. When an updated
    // worker takes over, refresh only if the player is still on the title
    // screen; never interrupt a campaign in progress. Otherwise the update is
    // picked up naturally on the next launch/reload.
    if (!hadController || reloading) return;
    if (!document.querySelector('.title-screen')) return;
    reloading = true;
    window.location.reload();
  });

  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((registration) => {
      const activateWaiting = (worker: ServiceWorker | null) => {
        if (worker && navigator.serviceWorker.controller) {
          worker.postMessage('SKIP_WAITING');
        }
      };

      activateWaiting(registration.waiting);

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            activateWaiting(registration.waiting ?? installing);
          }
        });
      });
    })
    .catch((err) => {
      console.warn('Crowns & Cards: service worker registration failed.', err);
    });
}

export function initPWA(): void {
  if (pwaInitialized) return;
  pwaInitialized = true;

  window.addEventListener('appinstalled', () => {
    acceptedInstall = true;
    window.__crownsDeferredPrompt = null;
    emitInstallChanged();
  });

  if (typeof window.matchMedia === 'function') {
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const onChange = () => emitInstallChanged();
    if (typeof standaloneQuery.addEventListener === 'function') {
      standaloneQuery.addEventListener('change', onChange);
    } else if (typeof (standaloneQuery as MediaQueryList & { addListener?: (cb: () => void) => void }).addListener === 'function') {
      (standaloneQuery as MediaQueryList & { addListener?: (cb: () => void) => void }).addListener?.(onChange);
    }
  }

  registerServiceWorker();
}
