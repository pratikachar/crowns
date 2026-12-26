import { ALL_FACTIONS } from './data/factions';

export interface CrownsLoaderAPI {
  setProgress: (progress: number, status?: string) => void;
  setStatus: (status: string) => void;
  finish: (message?: string) => void;
}

declare global {
  interface Window {
    CrownsLoader?: CrownsLoaderAPI;
  }
}

// Key art needed for the title screen, strategic map, and faction colors.
// Flags and ships come from the faction definitions so the list stays in sync.
const PRELOAD_IMAGES: string[] = Array.from(
  new Set<string>([
    'assets/menu_bg.png',
    'assets/europe_map.png',
    'assets/map_parchment_tex.png',
    'assets/faction_flags_sheet.png',
    ...ALL_FACTIONS.flatMap((f) => [f.flagPath, f.shipPath]),
  ])
);

const PRELOAD_FONTS = ['400 24px "MedievalSharp"', '400 16px "Spectral"', '700 16px "Spectral"'];
const IMAGE_TIMEOUT_MS = 12000;
const FONT_TIMEOUT_MS = 4000;
const MAX_CONCURRENT = 6;

const preloadedImages: HTMLImageElement[] = [];

function loadImageAsset(src: string): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const img = new Image();
    img.decoding = 'async';
    img.onload = finish;
    img.onerror = finish;
    img.src = src;
    preloadedImages.push(img);
    window.setTimeout(finish, IMAGE_TIMEOUT_MS);
  });
}

function loadFontAsset(spec: string): Promise<void> {
  if (!('fonts' in document) || typeof document.fonts?.load !== 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    document.fonts
      .load(spec)
      .then(finish)
      .catch(finish);
    window.setTimeout(finish, FONT_TIMEOUT_MS);
  });
}

/**
 * Preloads the core artwork and webfonts with a small concurrency pool so the
 * medieval loading screen can report steady, meaningful progress.
 */
export async function preloadGameAssets(onProgress: (ratio: number) => void): Promise<void> {
  const tasks: Array<() => Promise<void>> = [
    ...PRELOAD_IMAGES.map((src) => () => loadImageAsset(src)),
    ...PRELOAD_FONTS.map((spec) => () => loadFontAsset(spec)),
  ];
  const total = tasks.length;
  let completed = 0;
  let cursor = 0;

  onProgress(0);

  const runNext = async (): Promise<void> => {
    while (cursor < total) {
      const index = cursor++;
      try {
        await tasks[index]();
      } catch {
        // A failed asset must never trap the player on the loading screen.
      }
      completed++;
      onProgress(completed / total);
    }
  };

  await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENT, total) }, () => runNext()));
  onProgress(1);
}
