import { ArrowUpRight, MapPin, MessageCircle } from 'lucide-react';
import {
  ACADEMY_LOCATION,
  ACADEMY_MAP_URL,
  ACADEMY_NAME,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
} from '../lib/firebase';
import { SKYVON_LOGO } from '../lib/seed-data';
import type { Language } from '../lib/types';
import type { PublicPage } from './PublicHeader';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface PublicFooterProps {
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onNavigatePage: (page: PublicPage) => void;
  onLangChange: (lang: Language) => void;
}

export function PublicFooter({
  lang,
  theme,
  onThemeChange,
  onNavigatePage,
  onLangChange,
}: PublicFooterProps) {
  return (
    <footer className="bg-[#0b1f3a] text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <button
            type="button"
            onClick={() => onNavigatePage('home')}
            className="inline-flex items-center gap-3 text-left"
          >
            <img src={SKYVON_LOGO} alt="SkyVon Tech Academy" className="w-10 h-10 object-contain" />
            <div>
              <p className="text-lg font-bold tracking-tight text-white">SKYVON</p>
              <p className="text-xs text-[#00d4ff] font-medium">TECH ACADEMY</p>
            </div>
          </button>
          <p className="text-sm text-white/90 font-medium">
            শিখি <span className="text-[#00d4ff]">•</span> তৈরি করি{' '}
            <span className="text-[#00d4ff]">•</span> এগিয়ে যাই
          </p>
          <p className="text-sm text-slate-400 max-w-sm">
            {lang === 'bn'
              ? 'চাঁদপুরে Coding, Web Development ও Robotics শেখার আধুনিক হাইব্রিড প্রতিষ্ঠান।'
              : 'Modern hybrid IT education in Chandpur with Student and Guardian portals.'}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-white/10 rounded-lg">
              <button
                type="button"
                onClick={() => onLangChange('en')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  lang === 'en' ? 'bg-[#00d4ff] text-[#0b1f3a]' : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onLangChange('bn')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  lang === 'bn' ? 'bg-[#00d4ff] text-[#0b1f3a]' : 'text-slate-300 hover:text-white'
                }`}
              >
                বাংলা
              </button>
            </div>
            <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h2 className="text-sm font-semibold text-white">
            {lang === 'bn' ? 'লিংকসমূহ' : 'Pages'}
          </h2>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>
              <button type="button" onClick={() => onNavigatePage('courses')} className="hover:text-[#00d4ff] transition-colors">
                {lang === 'bn' ? 'কোর্সসমূহ' : 'Courses'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigatePage('about')} className="hover:text-[#00d4ff] transition-colors">
                {lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigatePage('team')} className="hover:text-[#00d4ff] transition-colors">
                {lang === 'bn' ? 'টিম' : 'Team'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigatePage('projects')} className="hover:text-[#00d4ff] transition-colors">
                {lang === 'bn' ? 'প্রজেক্ট' : 'Projects'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigatePage('contact')} className="hover:text-[#00d4ff] transition-colors">
                {lang === 'bn' ? 'যোগাযোগ ও ভর্তি' : 'Contact & Admissions'}
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3">
          <h2 className="text-sm font-semibold text-white">
            {lang === 'bn' ? 'যোগাযোগ' : 'Contact'}
          </h2>
          <a
            href={ACADEMY_MAP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2.5 text-sm text-slate-300 hover:text-[#00d4ff] transition-colors"
          >
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#00d4ff]" />
            <span>{ACADEMY_LOCATION}</span>
          </a>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 text-sm text-slate-300 hover:text-[#00d4ff] transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0 text-[#00d4ff]" />
            <span className="font-mono">WhatsApp: {WHATSAPP_DISPLAY}</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} {ACADEMY_NAME}</span>
          <span>Chandpur, Bangladesh</span>
        </div>
      </div>
    </footer>
  );
}
