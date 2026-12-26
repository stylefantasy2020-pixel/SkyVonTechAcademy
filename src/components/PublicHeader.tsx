import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Language } from '../lib/types';
import { SKYVON_LOGO } from '../lib/seed-data';

export type PublicPage = 'home' | 'courses' | 'about' | 'team' | 'projects' | 'contact';

interface PublicHeaderProps {
  lang: Language;
  activePage: PublicPage;
  isSignedIn: boolean;
  userName?: string;
  signingIn?: boolean;
  onNavigatePage: (page: PublicPage) => void;
  onOpenPortal: () => void;
  onSignIn: () => void;
}

export function PublicHeader({
  lang,
  activePage,
  isSignedIn,
  userName = '',
  signingIn = false,
  onNavigatePage,
  onOpenPortal,
  onSignIn,
}: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);
  const firstName = userName.trim().split(/\s+/)[0] || '';
  const portalLabel = firstName
    ? `${firstName.slice(0, 14)} · ${lang === 'bn' ? 'পোর্টাল' : 'Portal'}`
    : lang === 'bn'
      ? 'পোর্টাল'
      : 'Portal';

  const links: Array<{ id: PublicPage; label: string }> = [
    { id: 'courses', label: lang === 'bn' ? 'কোর্স' : 'Courses' },
    { id: 'about', label: lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About' },
    { id: 'team', label: lang === 'bn' ? 'টিম' : 'Team' },
    { id: 'projects', label: lang === 'bn' ? 'প্রজেক্ট' : 'Projects' },
    { id: 'contact', label: lang === 'bn' ? 'ভর্তি' : 'Contact' },
  ];

  function handleSelect(page: PublicPage) {
    setMenuOpen(false);
    onNavigatePage(page);
  }

  return (
    <>
      {menuOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/20 dark:bg-black/40 md:hidden animate-fade-in"
        />
      )}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-white/95 dark:bg-[#07111f]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 transition-colors duration-200"
      >
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + real SkyVon logo */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
        >
          <img
            src={SKYVON_LOGO}
            alt="SkyVon logo"
            className="w-8 h-8 object-contain shrink-0"
          />
          <span className="text-lg font-bold tracking-tight text-[#0b1f3a] dark:text-white">
            SKYVON
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {links.map((link) => {
            const active = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleSelect(link.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm ${
                  active
                    ? 'text-[#0b1f3a] dark:text-white font-semibold border-[#00d4ff]'
                    : 'border-transparent hover:text-[#0b1f3a] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={!isSignedIn && signingIn}
            onClick={isSignedIn ? onOpenPortal : onSignIn}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b1f3a]"
          >
            {isSignedIn
              ? portalLabel
              : signingIn
                ? 'Signing in...'
                : lang === 'bn'
                  ? 'সাইন ইন'
                  : 'Sign In'}
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#0b1f3a] dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1f3a] px-6 py-4 space-y-1.5 animate-fade-in">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className={`block w-full text-left py-2.5 text-sm font-medium ${
              activePage === 'home'
                ? 'text-[#0b1f3a] dark:text-[#00d4ff] font-semibold'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {lang === 'bn' ? 'হোম' : 'Home'}
          </button>
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleSelect(link.id)}
              className={`block w-full text-left py-2.5 text-sm font-medium ${
                activePage === link.id
                  ? 'text-[#0b1f3a] dark:text-[#00d4ff] font-semibold'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            disabled={!isSignedIn && signingIn}
            onClick={() => {
              setMenuOpen(false);
              if (isSignedIn) onOpenPortal();
              else onSignIn();
            }}
            className="mt-3 w-full py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-60"
          >
            {isSignedIn ? portalLabel : signingIn ? 'Signing in...' : lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
          </button>
        </div>
      )}
    </header>
    </>
  );
}
