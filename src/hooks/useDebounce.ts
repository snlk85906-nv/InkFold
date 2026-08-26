import { useState, useEffect } from "react";

/**
 * Custom hook that debounces any fast-changing value (e.g. search inputs).
 *
 * @param value The value to debounce.
 * @param delay Milliseconds to delay before updating the debounced value (default: 300ms).
 * @returns The debounced value.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
