import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const THEME_KEY = 'rm-theme';

function initialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'dark';
}

/** Dark by default (the cinematic night-flight look); remembers the visitor's choice once they toggle. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    // Swap only the theme class: other classes on <html> (intro lock, open dialogs) must survive.
    const root = document.documentElement;
    root.classList.remove('rm-light', 'rm-dark');
    root.classList.add(`rm-${theme}`);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#07080b' : '#f4f1ea');
  }, [theme]);

  const toggleTheme = useCallback(() => {
    // A brief colour crossfade while the theme changes (skipped for reduced motion).
    const root = document.documentElement;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('rm-theme-anim');
      window.setTimeout(() => root.classList.remove('rm-theme-anim'), 520);
    }
    setTheme((t) => {
      const next: Theme = t === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        /* storage unavailable */
      }
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
