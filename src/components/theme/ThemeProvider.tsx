'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { Toaster } from 'sonner';

type Theme = 'light' | 'dark';
type ThemeContextValue = { theme: Theme; setTheme: (theme: Theme) => void };
const STORAGE_KEY = 'architect-plus-theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setCurrentTheme] = useState<Theme>('light');

  useEffect(() => {
    let preference: string | null = null;
    try {
      preference = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.error('Could not read the saved theme preference.', error);
    }
    const savedTheme = preference === 'dark' ? 'dark' : 'light';
    applyTheme(savedTheme);
    setCurrentTheme(savedTheme);
  }, []);

  function setTheme(next: Theme) {
    applyTheme(next);
    setCurrentTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (error) {
      console.error('Could not save the theme preference.', error);
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
      <Toaster theme={theme} position="bottom-right" richColors closeButton />
    </ThemeContext.Provider>
  );
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('ThemeToggle must be used within ThemeProvider.');

  const { theme, setTheme } = context;
  const buttonClass = (active: boolean) =>
    `grid h-8 w-8 place-items-center rounded-md transition-colors ${active ? 'bg-slate-100 text-amber-500 shadow-sm' : 'text-muted hover:bg-slate-100 hover:text-ink'}`;

  return (
    <div role="group" aria-label="Color theme" className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-line bg-white p-0.5 ${className}`}>
      <button type="button" aria-label="Use light theme" aria-pressed={theme === 'light'} title="Light mode" className={buttonClass(theme === 'light')} onClick={() => setTheme('light')}>
        <Sun size={16} />
      </button>
      <button type="button" aria-label="Use dark theme" aria-pressed={theme === 'dark'} title="Dark mode" className={buttonClass(theme === 'dark')} onClick={() => setTheme('dark')}>
        <Moon size={16} />
      </button>
    </div>
  );
}
