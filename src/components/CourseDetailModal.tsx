import { Check, X } from 'lucide-react';
import { getCoursePricing, resolveCourseImage } from '../lib/course-utils';
import type { Batch, Course, Language } from '../lib/types';
import { formatBdt } from '../lib/i18n';

interface CourseDetailModalProps {
  course: Course | null;
  batches: Batch[];
  lang: Language;
  onClose: () => void;
  onApply: (course: Course, batchId?: string) => void;
}

export function CourseDetailModal({
  course,
  batches,
  lang,
  onClose,
  onApply,
}: CourseDetailModalProps) {
  if (!course) return null;

  const relatedBatches = batches.filter((b) => b.courseId === course.id);
  const title = lang === 'bn' ? course.titleBn : course.title;
  const subtitle = lang === 'bn' ? course.subtitleBn : course.subtitle;
  const description = lang === 'bn' ? course.descriptionBn : course.description;
  const pricing = getCoursePricing(course);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <div className="bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-700 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto animate-modal-in">
        <div className="sticky top-0 bg-white dark:bg-[#0d1c32] border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {course.category} · {course.mode.toUpperCase()} · <span className="tabular-nums">{course.durationWeeks} weeks</span>
            </p>
            <h2 id="course-modal-title" className="text-xl font-semibold text-slate-900 dark:text-white truncate">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6 items-start">
            <div className="md:col-span-2 aspect-4/3 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
              <img
                src={resolveCourseImage(course)}
                alt={course.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-3 space-y-4">
              {subtitle && (
                <p className="text-sm font-medium text-sky-700 dark:text-[#00d4ff]">{subtitle}</p>
              )}
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'bn' ? 'কোর্স ফি' : 'Course Fee'}</p>
                  <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                    <p className="text-base font-semibold text-slate-900 dark:text-[#00d4ff] font-mono tabular-nums">
                      {formatBdt(pricing.effectiveFee)}
                    </p>
                    {pricing.hasDiscount && (
                      <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                        {formatBdt(pricing.regularFee)}
                      </span>
                    )}
                  </div>
                  {pricing.hasDiscount && (
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {pricing.discountPercent}% OFF
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'bn' ? 'সময়কাল' : 'Duration'}</p>
                  <p className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                    {course.durationWeeks} {lang === 'bn' ? 'সপ্তাহ' : 'weeks'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'bn' ? 'উপযুক্ত' : 'Audience'}</p>
                  <p className="text-base font-semibold text-slate-900 dark:text-white mt-0.5">{course.audience}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                {lang === 'bn' ? 'সিলেবাস মডিউল' : 'Syllabus Modules'}
              </h3>
              <ul className="space-y-2.5">
                {course.syllabus.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                {lang === 'bn' ? 'প্র্যাকটিক্যাল প্রোজেক্ট' : 'Hands-on Projects'}
              </h3>
              <ul className="space-y-2.5">
                {course.projects.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                    <Check className="w-4 h-4 text-sky-600 dark:text-[#00d4ff] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              {lang === 'bn' ? 'চলমান ব্যাচসমূহ' : 'Available Batches'}
            </h3>
            {relatedBatches.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {lang === 'bn'
                  ? 'পরবর্তী ব্যাচের জন্য এখনই আবেদন করুন।'
                  : 'No active cohort scheduled yet. Apply now to join the upcoming intake.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {relatedBatches.map((batch) => {
                  const seatsLeft = Math.max(0, batch.seatLimit - batch.enrolledCount);
                  return (
                    <div
                      key={batch.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          <span className="font-mono">{batch.batchCode}</span> · {batch.scheduleText}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {batch.mode} · {batch.campusRoom || 'Online'} · {batch.instructorName} ·{' '}
                          <span className="tabular-nums">{seatsLeft} seats left</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApply(course, batch.id)}
                        className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] transition-colors whitespace-nowrap shrink-0"
                      >
                        {lang === 'bn' ? 'এই ব্যাচে আবেদন' : 'Apply to Batch'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-end gap-3 bg-slate-50 dark:bg-slate-900/70">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {lang === 'bn' ? 'বন্ধ করুন' : 'Close'}
          </button>
          <button
            type="button"
            onClick={() => onApply(course)}
            className="px-5 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] transition-colors"
          >
            {lang === 'bn' ? 'ভর্তির আবেদন করুন' : 'Apply for Admission'}
          </button>
        </div>
      </div>
    </div>
  );
}
