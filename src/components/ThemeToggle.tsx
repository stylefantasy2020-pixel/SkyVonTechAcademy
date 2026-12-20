import { Moon, Sun } from 'lucide-react';

export type Theme = 'light' | 'dark';

interface ThemeToggleProps {
  theme: Theme;
  onChange: (next: Theme) => void;
  variant?: 'default' | 'onDark';
}

export function ThemeToggle({ theme, onChange, variant = 'default' }: ThemeToggleProps) {
  const wrapperClass =
    variant === 'onDark'
      ? 'inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg'
      : 'inline-flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800 rounded-lg';

  const activeClass =
    variant === 'onDark'
      ? 'bg-[#00d4ff] text-[#0b1f3a]'
      : 'bg-white dark:bg-slate-950 text-[#0b1f3a] dark:text-[#00d4ff] shadow-xs';

  const inactiveClass =
    variant === 'onDark'
      ? 'text-slate-300 hover:text-white'
      : 'text-slate-600 dark:text-slate-400 hover:text-[#0b1f3a] dark:hover:text-white';

  return (
    <div className={wrapperClass} role="group" aria-label="Theme switch">
      <button
        type="button"
        onClick={() => onChange('light')}
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
          theme === 'light' ? activeClass : inactiveClass
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
        Light
      </button>
      <button
        type="button"
        onClick={() => onChange('dark')}
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
          theme === 'dark' ? activeClass : inactiveClass
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
        Dark
      </button>
    </div>
  );
}
