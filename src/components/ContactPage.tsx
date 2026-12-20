import { MapPin, MessageCircle } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ACADEMY_LOCATION,
  ACADEMY_MAP_URL,
  WHATSAPP_DISPLAY,
  WHATSAPP_URL,
} from '../lib/firebase';
import type { Batch, Course, Language } from '../lib/types';
import { AdmissionSection } from './AdmissionSection';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface ContactPageProps {
  courses: Course[];
  batches: Batch[];
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  user: User | null;
  selectedCourseId: string;
  selectedBatchId: string;
  onSignIn: () => void;
  onOpenPortal: () => void;
}

export function ContactPage({
  courses,
  batches,
  lang,
  theme,
  onThemeChange,
  user,
  selectedCourseId,
  selectedBatchId,
  onSignIn,
  onOpenPortal,
}: ContactPageProps) {
  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      <section className="bg-[#0b1f3a] dark:bg-[#060f1d] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl animate-rise">
            <p className="text-xs font-semibold text-[#00d4ff]">
              {lang === 'bn' ? 'যোগাযোগ ও ভর্তি' : 'Contact & Admissions'}
            </p>
            <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-tight leading-tight">
              {lang === 'bn'
                ? 'কোর্স বা ভর্তি নিয়ে কথা বলুন।'
                : 'Apply online or reach our Chandpur campus.'}
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'কোর্স সম্পর্কে জানতে বা ভর্তি বিষয়ে প্রশ্ন করতে SkyVon Tech Academy-র সঙ্গে যোগাযোগ করুন।'
                : 'Submit your online admission below to track review status in the Student Portal, or message us directly on WhatsApp.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-6 text-sm text-slate-200">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#00d4ff] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#00d4ff]" />
                <span className="font-mono">{WHATSAPP_DISPLAY}</span>
              </a>
              <a
                href={ACADEMY_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#00d4ff] transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#00d4ff]" />
                <span>{ACADEMY_LOCATION}</span>
              </a>
            </div>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
        </div>
      </section>

      <AdmissionSection
        courses={courses}
        batches={batches}
        lang={lang}
        user={user}
        selectedCourseId={selectedCourseId}
        selectedBatchId={selectedBatchId}
        onSignIn={onSignIn}
        onOpenPortal={onOpenPortal}
      />
    </main>
  );
}
