import { useEffect, useState } from 'react';

export function useCyclingLabel(
  labels: readonly string[],
  active: boolean,
  intervalMs = 2600,
): string {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active || labels.length <= 1) {
      setIndex(0);
      return;
    }
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % labels.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [active, intervalMs, labels]);

  return labels[Math.min(index, labels.length - 1)] ?? '';
}
