import { ArrowRight, Bot, Code2, Gamepad2, Globe2, Smartphone, Terminal } from 'lucide-react';
import type { Language } from '../lib/types';
import type { PublicPage } from './PublicHeader';
import { Reveal } from './Reveal';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface ProjectsPageProps {
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onNavigatePage: (page: PublicPage) => void;
}

const projectIdeas = [
  { title: 'নিজের একটি Web page', titleEn: 'Personal Web Portfolio', category: 'Web Development', icon: Globe2 },
  { title: 'প্রথম Python tool', titleEn: 'First Python Utility', category: 'Programming', icon: Terminal },
  { title: 'ছোট arcade game', titleEn: '2D Arcade Mini Game', category: 'Game Development', icon: Gamepad2 },
  { title: 'সাধারণ App-এর ধারণা', titleEn: 'Mobile App Prototype', category: 'App Development', icon: Smartphone },
  { title: 'Sensor নিয়ে পরীক্ষা', titleEn: 'Arduino Sensor Lab', category: 'Robotics', icon: Bot },
  { title: 'Creative coding sketch', titleEn: 'Creative Coding Sketch', category: 'Coding', icon: Code2 },
];

export function ProjectsPage({ lang, theme, onThemeChange, onNavigatePage }: ProjectsPageProps) {
  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      <section className="bg-[#0b1f3a] dark:bg-[#060f1d] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl animate-rise">
            <p className="text-xs font-semibold text-[#00d4ff]">
              {lang === 'bn' ? 'প্রজেক্ট' : 'Projects & Practice Ideas'}
            </p>
            <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-tight leading-tight">
              {lang === 'bn'
                ? 'কী ধরনের কাজ করা যায়, কিছু ধারণা দেখুন।'
                : 'What students practice and build.'}
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'Web page, Python tool, game বা sensor experiment—শেখার সময় এ ধরনের ছোট কাজের ধারণা নিয়ে অনুশীলন করা যায়।'
                : 'Sample starter builds across coding, web engineering, Python automation, and Arduino robotics.'}
            </p>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projectIdeas.map(({ title, titleEn, category, icon: Icon }, idx) => (
            <Reveal key={titleEn} delayMs={idx * 60}>
              <article className="h-full bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden card-lift hover:border-[#00d4ff]/60 dark:hover:border-[#00d4ff]/50">
                <div className="h-40 bg-[#0b1f3a] dark:bg-[#061020] flex items-center justify-center group">
                  <Icon
                    className="w-12 h-12 text-[#00d4ff] transition-transform duration-300 group-hover:scale-110"
                    strokeWidth={1.4}
                  />
                </div>
                <div className="p-6 space-y-2">
                  <p className="text-xs font-medium text-sky-700 dark:text-[#00d4ff]">{category}</p>
                  <h2 className="text-lg font-semibold text-[#0b1f3a] dark:text-white">
                    {lang === 'bn' ? title : titleEn}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {lang === 'bn'
                      ? 'শেখার সময় অনুশীলনের জন্য একটি প্রাথমিক ধারণা।'
                      : 'A guided starter concept built step by step during hybrid coursework.'}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'bn'
            ? 'এগুলো উদাহরণ হিসেবে দেওয়া প্রজেক্টের ধারণা—শিক্ষার্থীদের সম্পন্ন কাজের গ্যালারি নয়।'
            : 'These represent example coursework project concepts introduced across academy tracks.'}
        </p>

        <button
          type="button"
          onClick={() => onNavigatePage('contact')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b1f3a] dark:text-[#00d4ff] hover:text-sky-700 dark:hover:text-[#4be0ff]"
        >
          {lang === 'bn' ? 'হাতে-কলমে শেখা সম্পর্কে জানুন' : 'Ask about hands-on learning & admission'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </main>
  );
}
