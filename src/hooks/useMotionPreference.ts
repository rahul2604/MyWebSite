import { useEffect, useState } from 'react';

export type MotionPreference = 'full' | 'reduced';

const QUERY = '(prefers-reduced-motion: reduce)';

/** 'reduced' when the visitor asked the OS for less motion. Known on the first render (no flash). */
export function useMotionPreference(): MotionPreference {
  const [pref, setPref] = useState<MotionPreference>(() =>
    typeof window !== 'undefined' && window.matchMedia(QUERY).matches ? 'reduced' : 'full',
  );
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = () => setPref(mq.matches ? 'reduced' : 'full');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return pref;
}
