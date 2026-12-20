import { ArrowRight, ArrowUpRight, BookOpen, Compass, Cpu, Lightbulb, Rocket, Target } from 'lucide-react';
import { WHATSAPP_URL } from '../lib/firebase';
import type { Language } from '../lib/types';
import type { PublicPage } from './PublicHeader';
import { Reveal } from './Reveal';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface AboutPageProps {
  lang: Language;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onNavigatePage: (page: PublicPage) => void;
}

const pillars = [
  {
    icon: Target,
    title: 'Clear Foundations',
    titleBn: 'পরিষ্কার ভিত্তি',
    description: 'Students start from logic and real understanding rather than rote memorization.',
    descriptionBn: 'মুখস্থ না করে লজিক ও ধারণা পরিষ্কার করার মাধ্যমে শেখার শুরু।',
  },
  {
    icon: Cpu,
    title: 'Hybrid Labs & Live Online',
    titleBn: 'হাইব্রিড ল্যাব ও লাইভ অনলাইন',
    description: 'Attend in person at our Chandpur campus or join synchronized live online sessions.',
    descriptionBn: 'চাঁদপুর ক্যাম্পাসে সরাসরি অথবা লাইভ অনলাইনে ক্লাসে অংশ নেওয়ার সুবিধা।',
  },
  {
    icon: Compass,
    title: 'Guided Family Visibility',
    titleBn: 'অভিভাবকদের জন্য স্বচ্ছতা',
    description: 'Student and Guardian portals keep attendance, notices, and fees organized in one place.',
    descriptionBn: 'স্টুডেন্ট ও গার্ডিয়ান পোর্টালের মাধ্যমে উপস্থিতি, নোটিশ ও ফি সবসময় চোখের সামনে।',
  },
];

const reasons = [
  'Beginner-friendly explanations in both Bangla and English.',
  'Small hybrid batches for individual instructor guidance.',
  'Hands-on projects in Coding, Web Development, Python, and Robotics.',
  'Real attendance tracking and guardian portal transparency.',
];

const learningSteps = [
  { title: 'Learn', titleBn: 'শিখুন', description: 'Understand concepts clearly with guided examples.', descriptionBn: 'সহজ উদাহরণের মাধ্যমে মূল ধারণা পরিষ্কার করুন।', icon: BookOpen },
  { title: 'Practice', titleBn: 'অনুশীলন', description: 'Apply ideas in classroom labs and live exercises.', descriptionBn: 'ল্যাবে ও লাইভ সেশনে নিয়মিত অনুশীলন করুন।', icon: Lightbulb },
  { title: 'Build', titleBn: 'তৈরি করুন', description: 'Create real websites, apps, games, and robots.', descriptionBn: 'নিজের হাতে ওয়েবসাইট, গেম, অ্যাপ ও রোবট তৈরি করুন।', icon: Cpu },
  { title: 'Improve', titleBn: 'উন্নত করুন', description: 'Debug, review feedback, and refine your work.', descriptionBn: 'ফিডব্যাক নিয়ে ভুল ঠিক করে আরও ভালো করুন।', icon: Rocket },
];

export function AboutPage({ lang, theme, onThemeChange, onNavigatePage }: AboutPageProps) {
  return (
    <main className="bg-[#f6f9fc] dark:bg-[#07111f] transition-colors duration-200">
      <section className="bg-[#0b1f3a] dark:bg-[#060f1d] text-white py-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl animate-rise">
            <p className="text-xs font-semibold text-[#00d4ff]">
              {lang === 'bn' ? 'আমাদের সম্পর্কে' : 'About SkyVon Tech Academy'}
            </p>
            <h1 className="text-[clamp(2rem,4vw,3.1rem)] font-bold tracking-tight leading-tight">
              {lang === 'bn'
                ? 'মুখস্থ নয়, বুঝে এবং হাতে-কলমে প্রযুক্তি শেখার পরিবেশ।'
                : 'Learn by understanding, not memorising.'}
            </h1>
            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              {lang === 'bn'
                ? 'নতুন Technology শেখার পথটি সবার জন্য সহজবোধ্য ও উৎসাহব্যঞ্জক হওয়া দরকার। আমরা এমন শেখার পরিবেশ গড়তে চাই, যেখানে শিক্ষার্থীরা নিজের গতিতে বুঝে, চেষ্টা করে এবং তৈরি করে এগোতে পারে।'
                : 'SkyVon Tech Academy in Chandpur empowers students to understand modern technology at their own pace through practice, real projects, and supportive hybrid mentorship.'}
            </p>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} variant="onDark" />
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map(({ icon: Icon, title, titleBn, description, descriptionBn }, idx) => (
            <Reveal key={title} delayMs={idx * 70}>
              <article className="h-full bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 card-lift">
                <Icon className="w-6 h-6 text-[#0b1f3a] dark:text-[#00d4ff]" />
                <h2 className="text-lg font-semibold text-[#0b1f3a] dark:text-white">
                  {lang === 'bn' ? titleBn : title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'bn' ? descriptionBn : description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-[#0b192e] border-y border-slate-200 dark:border-slate-800 py-16 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <Reveal className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold text-sky-700 dark:text-[#00d4ff]">Why SkyVon Tech Academy</p>
            <h2 className="text-3xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
              {lang === 'bn' ? 'কেন আমাদের সাথে শিখবেন?' : 'Built for genuine understanding.'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'bn'
                ? 'ক্লাসরুম ও অনলাইন—দুই মাধ্যমেই নিয়মিত অনুশীলন, গাইডলাইন ও অভিভাবকের সাথে যোগাযোগ বজায় রেখে প্রতিটি শিক্ষার্থীকে এগিয়ে নেওয়া হয়।'
                : 'Whether learning coding for the first time or building full-stack web apps, every batch emphasizes steady practice and transparent family updates.'}
            </p>
          </Reveal>
          <Reveal delayMs={80} className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl bg-[#f6f9fc] dark:bg-[#07111f]">
            {reasons.map((reason, idx) => (
              <div key={reason} className="p-5 flex items-start gap-4">
                <span className="font-mono text-xs font-semibold text-sky-700 dark:text-[#00d4ff] tabular-nums mt-0.5">
                  0{idx + 1}.
                </span>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{reason}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
        <Reveal className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-sky-700 dark:text-[#00d4ff]">Our Learning Approach</p>
          <h2 className="text-3xl font-semibold tracking-tight text-[#0b1f3a] dark:text-white">
            Learn → Practice → Build → Improve
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {lang === 'bn'
              ? 'ধারণা বোঝা থেকে নিজের project তৈরি—প্রতিটি ধাপেই অনুশীলন, কৌতূহল ও উন্নতির সুযোগ থাকে।'
              : 'Every module moves learners smoothly from curiosity to working software and hardware builds.'}
          </p>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {learningSteps.map(({ title, titleBn, description, descriptionBn, icon: Icon }, idx) => (
            <Reveal key={title} delayMs={idx * 65}>
              <article className="h-full bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 card-lift">
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-sky-600 dark:text-[#00d4ff]" />
                  <span className="font-mono text-xs text-slate-400 tabular-nums">0{idx + 1}</span>
                </div>
                <h3 className="text-base font-semibold text-[#0b1f3a] dark:text-white">
                  {lang === 'bn' ? titleBn : title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'bn' ? descriptionBn : description}
                </p>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="bg-[#0b1f3a] dark:bg-[#0d1c32] dark:border dark:border-slate-800 text-white rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="text-2xl font-semibold">
                {lang === 'bn' ? 'শিখতে আগ্রহী? আজই কথা বলুন।' : 'Curious about what you can learn?'}
              </h3>
              <p className="text-sm text-slate-300 max-w-xl">
                {lang === 'bn'
                  ? 'শিক্ষার্থী ও অভিভাবকদের স্বাগতম—আমাদের কোর্সগুলো দেখে নিন অথবা ভর্তি সম্পর্কে জানুন।'
                  : 'Explore our hybrid programs or speak with our Chandpur campus team on WhatsApp.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigatePage('courses')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
              >
                {lang === 'bn' ? 'কোর্সগুলো দেখুন' : 'Explore Courses'}
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white border border-white/25 rounded-lg hover:bg-white/10"
              >
                WhatsApp
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
