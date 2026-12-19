import { useEffect, useState } from 'react';

const read = () => {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  return w >= 1024 ? 'desktop' : w >= 640 ? 'tablet' : 'mobile';
};

/** 'desktop' | 'tablet' | 'mobile' – only re-renders when the tier actually changes. */
export function useMediaTier() {
  const [tier, setTier] = useState(read);
  useEffect(() => {
    const onResize = () => setTier((prev) => {
      const next = read();
      return next === prev ? prev : next;
    });
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return tier;
}
