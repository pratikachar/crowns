const memoryStore = new Map<string, string>();

function safeLocalGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

function safeLocalSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

function safeLocalDelete(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memoryStore.delete(key);
  }
}

export const platformStorage = {
  async get<T>(key: string, defaultValue: T | null = null): Promise<T | null> {
    const pf = window.pillowfort?.storage;
    if (pf) {
      try {
        const val = await Promise.race([
          pf.get<T>(key, defaultValue ?? undefined),
          new Promise<T | null>((resolve) =>
            setTimeout(() => resolve(defaultValue), 800)
          ),
        ]);
        return val ?? defaultValue;
      } catch {
        return defaultValue;
      }
    }
    const raw = safeLocalGet(`crowns_cards_${key}`);
    if (!raw) return defaultValue;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return defaultValue;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    const pf = window.pillowfort?.storage;
    if (pf) {
      try {
        await pf.set(key, value);
        return;
      } catch {
        // fall through
      }
    }
    try {
      safeLocalSet(`crowns_cards_${key}`, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  },

  async delete(key: string): Promise<void> {
    const pf = window.pillowfort?.storage;
    if (pf) {
      try {
        await pf.delete(key);
        return;
      } catch {
        // fall through
      }
    }
    safeLocalDelete(`crowns_cards_${key}`);
  },

  onAutoSave(
    callback: () => Record<string, unknown> | void,
    intervalMs = 15000
  ): () => void {
    const pf = window.pillowfort?.storage;
    if (pf?.onAutoSave) {
      return pf.onAutoSave(callback, { intervalMs });
    }
    const handleUnload = () => {
      const data = callback();
      if (data && typeof data === 'object') {
        for (const [k, v] of Object.entries(data)) {
          try {
            safeLocalSet(`crowns_cards_${k}`, JSON.stringify(v));
          } catch {
            // ignore
          }
        }
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  },
};
