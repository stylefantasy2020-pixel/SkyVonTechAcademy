import { Languages } from 'lucide-react';
import type { Language } from '../lib/types';

interface LanguageToggleProps {
  lang: Language;
  onChange: (next: Language) => void;
  variant?: 'default' | 'onDark';
}

export function LanguageToggle({ lang, onChange, variant = 'default' }: LanguageToggleProps) {
  const isBangla = lang === 'bn';
  const nextLang: Language = isBangla ? 'en' : 'bn';

  const buttonClass =
    variant === 'onDark'
      ? isBangla
        ? 'bg-[#00d4ff] text-[#0b1f3a] hover:bg-[#4be0ff]'
        : 'bg-white/10 text-white border border-white/25 hover:bg-white/20'
      : isBangla
        ? 'bg-slate-800 text-[#00d4ff] border border-slate-700 hover:bg-slate-700'
        : 'bg-white text-[#0b1f3a] border border-slate-300 hover:bg-slate-100';

  return (
    <button
      type="button"
      onClick={() => onChange(nextLang)}
      aria-label={isBangla ? 'Switch language to English' : 'ভাষা বাংলায় পরিবর্তন করুন'}
      title={isBangla ? 'Switch to English' : 'বাংলায় দেখুন'}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-all whitespace-nowrap shrink-0 ${buttonClass}`}
    >
      <Languages className="w-3.5 h-3.5" />
      <span>{isBangla ? 'English' : 'বাংলা'}</span>
    </button>
  );
}
