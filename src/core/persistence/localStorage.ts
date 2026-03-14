export function readStoredJson<T>(storageKey: string, fallbackValue: T): T {
  try {
    const rawValue = window.localStorage.getItem(storageKey);

    if (!rawValue) {
      return fallbackValue;
    }

    return JSON.parse(rawValue) as T;
  } catch {
    return fallbackValue;
  }
}

export function writeStoredJson(storageKey: string, value: unknown) {
  window.localStorage.setItem(storageKey, JSON.stringify(value));
}

export function removeStoredValue(storageKey: string) {
  window.localStorage.removeItem(storageKey);
}
