const STORAGE_KEYS = {
  WORKSPACE: "settleflow_workspace_v1",
  AUDIT: "settleflow_audit_log_v1",
} as const;

interface StorageData<T> {
  data: T;
  version: number;
  timestamp: number;
  checksum: string;
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

function generateChecksum(data: unknown): string {
  const str = JSON.stringify(data);
  return simpleHash(str);
}

export function secureSetItem<T>(key: string, data: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    const payload: StorageData<T> = {
      data,
      version: 1,
      timestamp: Date.now(),
      checksum: generateChecksum(data),
    };
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function secureGetItem<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const payload: StorageData<T> = JSON.parse(raw);

    // Verify checksum
    if (payload.checksum !== generateChecksum(payload.data)) {
      console.warn(`Checksum mismatch for ${key}, data may be corrupted`);
      return null;
    }

    // Version check for future migrations
    if (payload.version !== 1) {
      console.warn(`Unknown version ${payload.version} for ${key}`);
    }

    return payload.data;
  } catch {
    return null;
  }
}

export function secureRemoveItem(key: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function clearAllSecureStorage(): void {
  Object.values(STORAGE_KEYS).forEach(secureRemoveItem);
}

export { STORAGE_KEYS };