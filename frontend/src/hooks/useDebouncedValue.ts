import { useEffect, useState } from "react";

/** Nilai yang baru berubah setelah `value` diam selama `delayMs`, misalnya untuk kolom pencarian. */
export function useDebouncedValue<T>(value: T, delayMs = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
