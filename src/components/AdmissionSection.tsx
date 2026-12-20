import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType, WHATSAPP_NUMBER } from '../lib/firebase';
import { admissionInputSchema, type Batch, type Course, type DeliveryMode, type Language } from '../lib/types';
import { copy } from '../lib/i18n';

interface AdmissionSectionProps {
  courses: Course[];
  batches: Batch[];
  lang: Language;
  user: User | null;
  selectedCourseId: string;
  selectedBatchId: string;
  onSignIn: () => void;
  onOpenPortal: () => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#07111f] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';

export function AdmissionSection({
  courses,
  batches,
  lang,
  user,
  selectedCourseId,
  selectedBatchId,
  onSignIn,
  onOpenPortal,
}: AdmissionSectionProps) {
  const t = copy[lang].admission;

  const [applicantName, setApplicantName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [courseId, setCourseId] = useState(selectedCourseId || '');
  const [batchId, setBatchId] = useState(selectedBatchId || '');
  const [preferredMode, setPreferredMode] = useState<DeliveryMode>('hybrid');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  useEffect(() => {
    if (selectedCourseId) setCourseId(selectedCourseId);
    else if (!courseId && courses.length > 0) setCourseId(courses[0].id);
  }, [selectedCourseId, courses, courseId]);

  useEffect(() => {
    if (selectedBatchId) setBatchId(selectedBatchId);
  }, [selectedBatchId]);

  useEffect(() => {
    if (user) {
      if (!applicantName && user.displayName) setApplicantName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user, applicantName, email]);

  const filteredBatches = batches.filter((b) => b.courseId === courseId);
  const selectedCourse = courses.find((c) => c.id === courseId);

  function buildWhatsAppUrl() {
    const text = [
      'Assalamu Alaikum SkyVon Tech Academy,',
      `Student Name: ${applicantName || '—'}`,
      guardianName ? `Guardian Name: ${guardianName}` : '',
      `Phone: ${phone || '—'}`,
      `Course: ${selectedCourse?.title || '—'}`,
      `Preferred Mode: ${preferredMode}`,
      message ? `Note: ${message}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedId('');

    if (!user) {
      setErrorMsg(t.signInPrompt);
      return;
    }

    if (!selectedCourse) {
      setErrorMsg('Please select a course first.');
      return;
    }

    const parsed = admissionInputSchema.safeParse({
      applicantName,
      guardianName,
      phone,
      email,
      courseId: selectedCourse.id,
      courseTitle: selectedCourse.title,
      batchId: batchId || '',
      preferredMode,
      message,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Please check your input fields.');
      return;
    }

    setSubmitting(true);
    try {
      const ref = await addDoc(collection(db, 'admissions'), {
        ...parsed.data,
        applicantUid: user.uid,
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubmittedId(ref.id);
      setMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'admissions');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="admissions" className="py-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b192e] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-5">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">{t.heading}</h2>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-md">{t.subheading}</p>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">01. Hybrid Flexibility</p>
              <p className="mt-0.5">Attend hands-on labs at Campus A or join live online sessions from home.</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">02. Guardian Transparency</p>
              <p className="mt-0.5">Every enrolled student receives a shareable code so guardians can follow attendance and fees.</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">03. Real-Time Review Status</p>
              <p className="mt-0.5">Track your application from New → Contacted → Admitted directly in your portal.</p>
            </div>
          </div>

          <a
            href={buildWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-sky-700 dark:text-[#00d4ff] hover:underline pt-2"
          >
            {t.whatsapp}
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        <div className="lg:col-span-7 bg-slate-50 dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          {submittedId ? (
            <div className="py-6 space-y-4 animate-fade-in">
              <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Application Received</h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.success}</p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">Reference ID: {submittedId}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="px-4 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] transition-colors"
                >
                  Open Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedId('')}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Submit Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {!user && (
                <div className="p-4 bg-white dark:bg-[#07111f] border border-slate-200 dark:border-slate-700 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-slate-700 dark:text-slate-300">{t.signInPrompt}</p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign in with Google
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adm-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.studentName}
                  </label>
                  <input
                    id="adm-name"
                    type="text"
                    required
                    maxLength={100}
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    className={inputCls}
                    placeholder="e.g. Rafiqul Islam"
                  />
                </div>
                <div>
                  <label htmlFor="adm-guardian" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.guardianName}
                  </label>
                  <input
                    id="adm-guardian"
                    type="text"
                    maxLength={100}
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className={inputCls}
                    placeholder="Optional for younger students"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adm-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.phone}
                  </label>
                  <input
                    id="adm-phone"
                    type="tel"
                    required
                    maxLength={32}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`${inputCls} font-mono`}
                    placeholder="019XXXXXXXX"
                  />
                </div>
                <div>
                  <label htmlFor="adm-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.email}
                  </label>
                  <input
                    id="adm-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls}
                    placeholder="student@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="adm-course" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.selectCourse}
                  </label>
                  <select
                    id="adm-course"
                    value={courseId}
                    onChange={(e) => {
                      setCourseId(e.target.value);
                      setBatchId('');
                    }}
                    className={inputCls}
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="adm-batch" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.selectBatch}
                  </label>
                  <select
                    id="adm-batch"
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Next available batch</option>
                    {filteredBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.batchCode} ({b.mode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="adm-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    {t.mode}
                  </label>
                  <select
                    id="adm-mode"
                    value={preferredMode}
                    onChange={(e) => setPreferredMode(e.target.value as DeliveryMode)}
                    className={inputCls}
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="offline">Offline Campus</option>
                    <option value="online">Live Online</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="adm-msg" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  {t.notes}
                </label>
                <textarea
                  id="adm-msg"
                  rows={3}
                  maxLength={500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className={inputCls}
                  placeholder="Share schedule preference, prior experience, or questions..."
                />
              </div>

              {errorMsg && (
                <p className="text-sm text-rose-700 dark:text-rose-400 font-medium" role="alert">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting || !user || courses.length === 0}
                  className="px-6 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting ? 'Submitting...' : t.submit}
                </button>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  {t.whatsapp}
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
