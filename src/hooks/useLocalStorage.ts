import { useState, useEffect, useCallback } from 'react';

export function useLocalStorage<T>(key: string, defaultValue: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return defaultValue;
      return JSON.parse(raw) as T;
    } catch {
      return defaultValue;
    }
  });

  const setStoredValue = useCallback((v: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const next = v instanceof Function ? v(prev) : v;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch (e) {
        console.error('useLocalStorage save error', e);
      }
      return next;
    });
  }, [key]);

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key !== key || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [key]);

  return [value, setStoredValue];
}
