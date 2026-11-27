/** Minimal Web Storage surface used by the demo persisters. */

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Removes a key; falls back to an empty value when `removeItem` is absent. */
export function removeStoredItem(storage: StorageLike | null, key: string): void {
  if (storage === null) {
    return;
  }

  try {
    if (storage.removeItem === undefined) {
      storage.setItem(key, '');
    } else {
      storage.removeItem(key);
    }
  } catch {
    // Unavailable storage keeps the in-memory scenario working.
  }
}
