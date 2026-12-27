import { useState } from 'react';
import { getCoursePricing, resolveCourseImage } from '../lib/course-utils';
import { copy, formatBdt } from '../lib/i18n';
import type { Batch, Course, CourseCategory, Language } from '../lib/types';
import { CourseDetailModal } from './CourseDetailModal';
import { Reveal } from './Reveal';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface CoursesPageProps {
  courses: Course[];
  batches: Batch[];
  loading: boolean;
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenPortal: () => void;
  onApplyCourse: (courseId: string, batchId?: string) => void;
}

const CATEGORIES: Array<'All' | CourseCategory> = ['All', 'Young Creators', 'Web & Code', 'Robotics'];

export function CoursesPage({
  courses,
  batches,
  loading,
  lang,
  theme,
  onThemeChange,
  isSignedIn,
  onSignIn,
  onOpenPortal,
  onApplyCourse,
}: CoursesPageProps) {
  const t = copy[lang];
  const [categoryFilter, setCategoryFilter] = useState<'All' | CourseCategory>('All');
  const [activeCourse, setActiveCourse] = useState<Course | null>(null);

  const visibleCourses =
    categoryFilter === 'All'
      ? courses
      : courses.filter((c) => c.category === categoryFilter);

  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      <section className="bg-[#0b1f3a] dark:bg-[#060f1d] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl animate-rise">
            <p className="text-xs font-semibold text-[#00d4ff]">
              {lang === 'bn' ? 'কোর্স ও হাইব্রিড ব্যাচ' : 'Courses & Hybrid Batches'}
            </p>
            <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-tight leading-tight">
              {t.courses.heading}
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              {t.courses.subheading}
            </p>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white dark:bg-slate-950 text-[#0b1f3a] dark:text-[#00d4ff] shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0b1f3a] dark:hover:text-white'
                }`}
              >
                {cat === 'All' ? t.courses.all : cat}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {visibleCourses.length} {lang === 'bn' ? 'টি কোর্স' : 'courses'}
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-4/3 bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleCourses.length === 0 ? (
          <div className="bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.courses.empty}</p>
            {isSignedIn && (
              <button
                type="button"
                onClick={onOpenPortal}
                className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
              >
                {lang === 'bn' ? 'পোর্টাল খুলুন' : 'Open Portal'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCourses.map((course, idx) => {
              const pricing = getCoursePricing(course);
              const cardSummary =
                lang === 'bn'
                  ? course.subtitleBn || course.descriptionBn
                  : course.subtitle || course.description;
              return (
                <Reveal key={course.id} delayMs={idx * 55}>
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
                        <h2 className="text-lg font-semibold text-[#0b1f3a] dark:text-white leading-snug">
                          {lang === 'bn' ? course.titleBn : course.title}
                        </h2>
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
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-[#0b1f3a] dark:hover:text-white"
                        >
                          {t.courses.details}
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyCourse(course.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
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

        {/* Active Batches Timetable */}
        <Reveal className="pt-8 space-y-4">
          <h2 className="text-2xl font-semibold text-[#0b1f3a] dark:text-white">{t.batches.heading}</h2>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#0d1c32]">
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Mode & Room</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4 text-right">Seats</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {batches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No batches scheduled yet.
                    </td>
                  </tr>
                ) : (
                  batches.map((b) => {
                    const left = Math.max(0, b.seatLimit - b.enrolledCount);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0b1f3a] dark:text-[#00d4ff]">
                          {b.batchCode}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#0b1f3a] dark:text-white">{b.courseTitle}</td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                          <span className="capitalize">{b.mode}</span> · {b.campusRoom || 'Online'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{b.scheduleText}</td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{b.instructorName}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {left}/{b.seatLimit}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Reveal>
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
