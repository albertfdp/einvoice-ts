import { useEffect, useState } from 'react';

/**
 * Saves a blob under `filename` through a temporary object URL.
 *
 * @param blob
 * @param filename
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}

/**
 * `value`, once it has stopped changing for `delay` milliseconds.
 *
 * @param value
 * @param delay
 */
export function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);
  return debounced;
}

/**
 * `value`, or the last defined value while it is `undefined` (keeps a preview on screen).
 *
 * @param value
 */
export function useLatestDefined<T>(value: T | undefined): T | undefined {
  const [latest, setLatest] = useState(value);
  // Adjusting state while rendering is React's documented way to remember a previous value.
  if (value !== undefined && value !== latest) setLatest(value);
  return value ?? latest;
}
