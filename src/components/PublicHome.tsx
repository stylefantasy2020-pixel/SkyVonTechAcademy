import { ArrowRight, GraduationCap, ShieldCheck, Users } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { Batch, Course, Language, Notice } from '../lib/types';
import { getCoursePricing, resolveCourseImage } from '../lib/course-utils';
import { copy, formatBdt } from '../lib/i18n';
import { CourseDetailModal } from './CourseDetailModal';
import type { PublicPage } from './PublicHeader';
import { Reveal } from './Reveal';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface PublicHomeProps {
  courses: Course[];
  batches: Batch[];
  notices: Notice[];
  loading: boolean;
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  user: User | null;
  isAdmin: boolean;
  onLangChange: (lang: Language) => void;
  onSignIn: () => void;
  onOpenPortal: (initialTab?: 'student' | 'guardian' | 'admin') => void;
  onNavigatePage: (page: PublicPage) => void;
  onApplyCourse: (courseId: string, batchId?: string) => void;
}

export function PublicHome({
  courses,
  batches,
  notices,
  loading,
  lang,
  theme,
  onThemeChange,
  user,
  isAdmin,
  onLangChange,
  onSignIn,
  onOpenPortal,
  onNavigatePage,
  onApplyCourse,
}: PublicHomeProps) {
  const t = copy[lang];
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  const featuredCourses = courses.slice(0, 6);

  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      {/* Iconic SkyVon Deep Navy + Cyan Hero with tasteful GPU animations */}
      <section className="relative overflow-hidden bg-[#0b1f3a] dark:bg-[#060f1d] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-48 -right-24 w-[520px] h-[520px] rounded-full border border-dashed border-[#00d4ff]/20 animate-orbit-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-4 w-[360px] h-[360px] rounded-full border border-[#00d4ff]/15"
        />

        <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold text-[#00d4ff] animate-rise">
              {lang === 'bn'
                ? 'চাঁদপুরের হাইব্রিড আইটি একাডেমি'
                : 'SkyVon Tech Academy · Chandpur, Bangladesh'}
            </p>
            <h1 className="text-[clamp(2.35rem,4.8vw,3.9rem)] font-bold tracking-tight leading-[1.06] animate-rise-delay-1">
              {lang === 'bn' ? (
                <>
                  শিখি <span className="text-[#00d4ff]">•</span> তৈরি করি{' '}
                  <span className="text-[#00d4ff]">•</span> এগিয়ে যাই।
                </>
              ) : (
                <>
                  Learn <span className="text-[#00d4ff]">•</span> Build{' '}
                  <span className="text-[#00d4ff]">•</span> Grow with hybrid IT education.
                </>
              )}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl animate-rise-delay-2">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 animate-rise-delay-2">
              <button
                type="button"
                onClick={() => onNavigatePage('contact')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] active:scale-[0.98] transition-all"
              >
                {t.hero.primaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage('courses')}
                className="px-6 py-3 text-sm font-medium text-white border border-white/30 rounded-lg hover:bg-white/10 active:scale-[0.98] transition-all"
              >
                {t.hero.secondaryCta}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-3 animate-rise-delay-2">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Language</span>
                <div className="inline-flex items-center p-1 bg-white/10 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onLangChange('en')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      lang === 'en' ? 'bg-white text-[#0b1f3a]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => onLangChange('bn')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      lang === 'bn' ? 'bg-white text-[#0b1f3a]' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Theme</span>
                <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
              </div>
            </div>
          </div>

          {/* Gently floating SkyVon Code Window Visual */}
          <div className="lg:col-span-5 flex items-center justify-center animate-rise-delay-1">
            <div className="w-full max-w-sm bg-[#102947] border border-white/15 rounded-xl overflow-hidden shadow-2xl animate-float-slow">
              <div className="h-11 px-4 border-b border-white/10 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>skyvon-hybrid.ts</span>
                <span>Phase 1</span>
              </div>
              <pre className="p-5 text-xs sm:text-sm font-mono leading-relaxed text-slate-200 overflow-x-auto">
{`const academy = {
  name: "SkyVon Tech Academy",
  city: "Chandpur, BD",
  mode: "Hybrid",
  portals: [
    "Student Portal",
    "Guardian Portal",
    "Admin Workspace",
  ],
};`}
              </pre>
            </div>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="border-t border-white/10 bg-[#0b1f3a]/80 dark:bg-[#050c17]/90">
          <div className="max-w-7xl mx-auto px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#00d4ff]">
                {courses.length || 6}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{t.hero.statCourses}</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#00d4ff]">
                {batches.length || 4}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">{t.hero.statBatches}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">Offline + Live</p>
              <p className="text-xs text-slate-300 mt-0.5">{t.hero.statMode}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">3 Portals</p>
              <p className="text-xs text-slate-300 mt-0.5">{t.hero.statPortals}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="py-20 max-w-7xl mx-auto px-6">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-3xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
                {t.courses.heading}
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-400">{t.courses.subheading}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('courses')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b1f3a] dark:text-[#00d4ff] hover:text-sky-700 dark:hover:text-[#4be0ff] whitespace-nowrap shrink-0 transition-colors"
            >
              {lang === 'bn' ? 'সব কোর্স দেখুন' : 'View All Courses'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : featuredCourses.length === 0 ? (
          <Reveal>
            <div className="bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.courses.empty}</p>
              <button
                type="button"
                onClick={user ? () => onOpenPortal(isAdmin ? 'admin' : 'student') : onSignIn}
                className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] transition-colors"
              >
                {user ? 'Open Admin Workspace' : 'Sign In as Admin'}
              </button>
            </div>
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCourses.map((course, idx) => {
              const pricing = getCoursePricing(course);
              const cardSummary =
                lang === 'bn'
                  ? course.subtitleBn || course.descriptionBn
                  : course.subtitle || course.description;
              return (
                <Reveal key={course.id} delayMs={idx * 60}>
                  <article className="h-full bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between card-lift hover:border-[#00d4ff]/60 dark:hover:border-[#00d4ff]/50">
                    <div>
                      <div className="aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden group">
                        <img
                          src={resolveCourseImage(course)}
                          alt={course.title}
                          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        />
                      </div>
                      <div className="p-5 space-y-2.5">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {course.category} · <span className="capitalize">{course.mode}</span> ·{' '}
                          <span className="tabular-nums">
                            {course.durationWeeks} {t.courses.weeks}
                          </span>
                        </p>
                        <h3 className="text-lg font-semibold text-[#0b1f3a] dark:text-white leading-snug">
                          {lang === 'bn' ? course.titleBn : course.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {cardSummary}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                        <span className="font-mono text-base font-semibold text-[#0b1f3a] dark:text-[#00d4ff] tabular-nums">
                          {formatBdt(pricing.effectiveFee)}
                        </span>
                        {pricing.hasDiscount && (
                          <>
                            <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                              {formatBdt(pricing.regularFee)}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              -{pricing.discountPercent}%
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveCourse(course)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#0b1f3a] dark:hover:text-white transition-colors"
                        >
                          {t.courses.details}
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyCourse(course.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] active:scale-[0.97] transition-all"
                        >
                          {t.courses.apply}
                        </button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {/* Portals & Notices */}
      <section className="py-16 bg-white dark:bg-[#0b192e] border-t border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <Reveal className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <h2 className="text-3xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
                {lang === 'bn' ? 'স্টুডেন্ট, গার্ডিয়ান ও অ্যাডমিন পোর্টাল' : 'Dedicated Education Portals'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {lang === 'bn'
                  ? 'Google অ্যাকাউন্ট দিয়ে সাইন ইন করে ক্লাস লিংক, উপস্থিতি, ফি স্ট্যাটাস ও অ্যাডমিন ড্যাশবোর্ড ব্যবহার করুন।'
                  : 'Sign in with Google to access hybrid classes, attendance tracking, and guardian updates.'}
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-[#f6f9fc] dark:bg-[#07111f]">
              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <GraduationCap className="w-5 h-5 text-[#0b1f3a] dark:text-[#00d4ff] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#0b1f3a] dark:text-white">{t.portal.student}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Hybrid class schedule, live link, recordings, attendance, and guardian code.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onOpenPortal('student') : onSignIn())}
                  className="px-4 py-2 text-xs font-medium text-[#0b1f3a] dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  Open Student
                </button>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <Users className="w-5 h-5 text-[#0b1f3a] dark:text-[#00d4ff] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#0b1f3a] dark:text-white">{t.portal.guardian}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Link via student code to track attendance, notices, and fee payment status.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onOpenPortal('guardian') : onSignIn())}
                  className="px-4 py-2 text-xs font-medium text-[#0b1f3a] dark:text-white bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors"
                >
                  Open Guardian
                </button>
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-[#0b1f3a] dark:text-[#00d4ff] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#0b1f3a] dark:text-white">{t.portal.admin}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Manage courses, batches, admissions, attendance, fees, and guardian approvals.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => (user ? onOpenPortal('admin') : onSignIn())}
                  className="px-4 py-2 text-xs font-semibold text-white dark:text-[#0b1f3a] bg-[#0b1f3a] dark:bg-[#00d4ff] rounded-lg hover:bg-[#102947] dark:hover:bg-[#4be0ff] whitespace-nowrap shrink-0 transition-colors"
                >
                  {isAdmin ? 'Open Admin' : 'Admin Sign In'}
                </button>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={100} className="lg:col-span-5 space-y-5">
            <h2 className="text-2xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
              {t.notices.heading}
            </h2>
            <div className="bg-[#f6f9fc] dark:bg-[#07111f] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
              {notices.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No notices published yet.</div>
              ) : (
                notices.map((n) => (
                  <div key={n.id} className="p-5 space-y-1.5">
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      Audience: {n.audience} · Batch: {n.batchCode || 'ALL'}
                    </p>
                    <h3 className="text-sm font-semibold text-[#0b1f3a] dark:text-white">
                      {lang === 'bn' && n.titleBn ? n.titleBn : n.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lang === 'bn' && n.bodyBn ? n.bodyBn : n.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <CourseDetailModal
        course={activeCourse}
        batches={batches}
        lang={lang}
        onClose={() => setActiveCourse(null)}
        onApply={(course, batchId) => {
          setActiveCourse(null);
          onApplyCourse(course.id, batchId);
        }}
      />
    </main>
  );
}
