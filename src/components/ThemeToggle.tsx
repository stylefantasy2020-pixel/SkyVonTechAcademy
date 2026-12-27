import { Moon, Sun } from 'lucide-react';

export type Theme = 'light' | 'dark';

interface ThemeToggleProps {
  theme: Theme;
  onChange: (next: Theme) => void;
  variant?: 'default' | 'onDark';
}

export function ThemeToggle({ theme, onChange, variant = 'default' }: ThemeToggleProps) {
  const isDark = theme === 'dark';
  const nextTheme: Theme = isDark ? 'light' : 'dark';

  const buttonClass =
    variant === 'onDark'
      ? isDark
        ? 'bg-[#00d4ff] text-[#0b1f3a] hover:bg-[#4be0ff]'
        : 'bg-white/10 text-white border border-white/25 hover:bg-white/20'
      : isDark
        ? 'bg-slate-800 text-[#00d4ff] border border-slate-700 hover:bg-slate-700'
        : 'bg-white text-[#0b1f3a] border border-slate-300 hover:bg-slate-100';

  return (
    <button
      type="button"
      onClick={() => onChange(nextTheme)}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 ${buttonClass}`}
    >
      {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
