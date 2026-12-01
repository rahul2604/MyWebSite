import { useEffect, useState } from 'react';
import { MOTION_EVENT, motionChoice, type MotionChoice } from '@/lib/motion';

export type MotionPreference = MotionChoice;

/**
 * 'reduced' when the visitor asked for less motion: the OS setting by default, or the site's own
 * Motion switch / ?motion= override (src/lib/motion.ts). Known on the first render (no flash).
 */
export function useMotionPreference(): MotionPreference {
  const [pref, setPref] = useState<MotionPreference>(motionChoice);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPref(motionChoice());
    mq.addEventListener('change', onChange);
    window.addEventListener(MOTION_EVENT, onChange);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener(MOTION_EVENT, onChange);
    };
  }, []);
  return pref;
}
