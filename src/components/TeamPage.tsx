import { ArrowRight, BookOpenCheck, Braces, Lightbulb } from 'lucide-react';
import { TEAM_MEMBERS } from '../lib/seed-data';
import type { Language } from '../lib/types';
import type { PublicPage } from './PublicHeader';
import { Reveal } from './Reveal';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface TeamPageProps {
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onNavigatePage: (page: PublicPage) => void;
}

const teachingPrinciples = [
  {
    title: 'বুঝে শেখা',
    titleEn: 'Understand First',
    description: 'প্রশ্ন করা ও ধারণা পরিষ্কার করার মাধ্যমে নতুন বিষয় শেখার অভ্যাস গড়ে তুলি।',
    descriptionEn: 'Encourage curiosity and clear conceptual thinking before writing complex code.',
    icon: Lightbulb,
  },
  {
    title: 'কাজ করতে করতে শেখা',
    titleEn: 'Learn by Doing',
    description: 'অনুশীলনের সুযোগ নিয়ে শেখা বিষয়গুলো নিজের হাতে প্রয়োগ করুন।',
    descriptionEn: 'Practice concepts directly inside guided lab sessions and live coding classes.',
    icon: BookOpenCheck,
  },
  {
    title: 'নিজের Project তৈরি',
    titleEn: 'Build Real Projects',
    description: 'ছোট Project-এর মধ্য দিয়ে Coding, Web Development ও Robotics-এর ধারণা কাজে লাগান।',
    descriptionEn: 'Apply coding, web engineering, and robotics skills to meaningful portfolio builds.',
    icon: Braces,
  },
];

export function TeamPage({ lang, theme, onThemeChange, onNavigatePage }: TeamPageProps) {
  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      <section className="bg-[#0b1f3a] dark:bg-[#060f1d] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4 animate-rise">
            <p className="text-xs font-semibold text-[#00d4ff]">
              {lang === 'bn' ? 'আমাদের টিম' : 'Leadership & Mentors'}
            </p>
            <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-tight leading-tight">
              {lang === 'bn'
                ? 'শেখার প্রতিটি ধাপে পাশে থাকার অঙ্গীকার।'
                : 'Guided by mentors who build and teach.'}
            </h1>
            <p className="text-base text-slate-300 max-w-xl leading-relaxed">
              {lang === 'bn'
                ? 'Technology শেখা শুধু code মুখস্থ করা নয়—জানতে চাওয়া, চেষ্টা করা এবং নিজের হাতে কিছু তৈরি করা। SkyVon Tech Academy-তে শেখার এই যাত্রায় আমরা পাশে আছি।'
                : 'Meet the educators and engineers leading SkyVon Tech Academy’s hybrid coding, web development, and robotics programs in Chandpur.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigatePage('contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
              >
                {lang === 'bn' ? 'আমাদের সঙ্গে কথা বলুন' : 'Talk to Our Team'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#102947] border border-white/15 rounded-xl p-6 space-y-4 animate-float-slow">
            <div>
              <p className="text-sm font-semibold text-white">শিখি • তৈরি করি</p>
              <p className="text-xs text-[#00d4ff] mt-0.5">Learning Together</p>
            </div>
            <div className="divide-y divide-white/10 text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="font-mono text-xs text-[#00d4ff]">01</span>
                <span className="font-medium text-white">শিখুন (Learn)</span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="font-mono text-xs text-[#00d4ff]">02</span>
                <span className="font-medium text-white">অনুশীলন (Practice)</span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="font-mono text-xs text-[#00d4ff]">03</span>
                <span className="font-medium text-white">তৈরি (Build)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TEAM_MEMBERS.map((member, idx) => (
            <Reveal key={member.name} delayMs={idx * 75}>
              <article className="h-full bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col card-lift">
                <div className="aspect-[4/4.2] bg-slate-100 dark:bg-slate-800 overflow-hidden group">
                  <img
                    src={member.photo}
                    alt={`Portrait of ${member.name}`}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                </div>
                <div className="p-6 space-y-1.5">
                  <p className="text-xs font-semibold text-sky-700 dark:text-[#00d4ff]">{member.title}</p>
                  <h2 className="text-lg font-semibold text-[#0b1f3a] dark:text-white">{member.name}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{member.responsibilities}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-[#0b192e] border-t border-slate-200 dark:border-slate-800 py-16 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 space-y-10">
          <Reveal className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-sky-700 dark:text-[#00d4ff]">
              {lang === 'bn' ? 'আমাদের শেখানোর পদ্ধতি' : 'Teaching Philosophy'}
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
              {lang === 'bn' ? 'বাস্তব দক্ষতার শুরু হাতে-কলমে শেখায়।' : 'Real skill grows through hands-on work.'}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {teachingPrinciples.map(({ title, titleEn, description, descriptionEn, icon: Icon }, idx) => (
              <Reveal key={title} delayMs={idx * 70}>
                <article className="h-full bg-[#f6f9fc] dark:bg-[#07111f] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 card-lift">
                  <Icon className="w-5 h-5 text-[#0b1f3a] dark:text-[#00d4ff]" />
                  <h3 className="text-base font-semibold text-[#0b1f3a] dark:text-white">
                    {lang === 'bn' ? title : titleEn}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {lang === 'bn' ? description : descriptionEn}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
