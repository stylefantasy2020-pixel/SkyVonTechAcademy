import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  COURSE_PRESET_IMAGES,
  getCoursePricing,
  processCourseImageFile,
  resolveCourseImage,
} from '../lib/course-utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatBdt } from '../lib/i18n';
import { COURSE_IMAGE_MAP } from '../lib/seed-data';
import {
  courseInputSchema,
  sanitizeId,
  type Course,
  type CourseCategory,
  type CourseImageKey,
  type DeliveryMode,
} from '../lib/types';

interface CourseManagerProps {
  courses: Course[];
  onRefreshPublic: () => Promise<void>;
  onStatusMsg: (msg: string) => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const inputCls =
  'w-full px-3 py-2 text-sm bg-white dark:bg-[#07111f] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';
const labelCls = 'block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300';

const CATEGORIES: CourseCategory[] = ['Young Creators', 'Web & Code', 'Robotics'];
const MODES: DeliveryMode[] = ['hybrid', 'offline', 'online'];
const MAX_SYLLABUS = 8;
const MAX_PROJECTS = 6;

interface CourseFormState {
  id: string;
  slug: string;
  title: string;
  titleBn: string;
  subtitle: string;
  subtitleBn: string;
  category: CourseCategory;
  description: string;
  descriptionBn: string;
  audience: string;
  durationWeeks: string;
  feeBdt: string;
  discountFeeBdt: string;
  mode: DeliveryMode;
  imageKey: CourseImageKey;
  imageDataUrl: string;
  syllabus: string[];
  projects: string[];
  isPublished: boolean;
}

function emptyForm(): CourseFormState {
  return {
    id: '',
    slug: '',
    title: '',
    titleBn: '',
    subtitle: '',
    subtitleBn: '',
    category: 'Web & Code',
    description: '',
    descriptionBn: '',
    audience: 'Students & Beginners',
    durationWeeks: '12',
    feeBdt: '6000',
    discountFeeBdt: '',
    mode: 'hybrid',
    imageKey: 'web',
    imageDataUrl: '',
    syllabus: [''],
    projects: [''],
    isPublished: true,
  };
}

function formFromCourse(course: Course): CourseFormState {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    titleBn: course.titleBn,
    subtitle: course.subtitle || '',
    subtitleBn: course.subtitleBn || '',
    category: course.category,
    description: course.description,
    descriptionBn: course.descriptionBn,
    audience: course.audience || '',
    durationWeeks: String(course.durationWeeks),
    feeBdt: String(course.feeBdt),
    discountFeeBdt: course.discountFeeBdt && course.discountFeeBdt > 0 ? String(course.discountFeeBdt) : '',
    mode: course.mode,
    imageKey: course.imageKey,
    imageDataUrl: course.imageDataUrl || '',
    syllabus: course.syllabus.length > 0 ? [...course.syllabus] : [''],
    projects: course.projects.length > 0 ? [...course.projects] : [''],
    isPublished: course.isPublished !== false,
  };
}

export function CourseManager({ courses, onRefreshPublic, onStatusMsg }: CourseManagerProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const formTopRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<'list' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CourseFormState>(emptyForm);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgError, setImgError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function startNewCourse() {
    setEditingId(null);
    setForm(emptyForm());
    setFormError('');
    setImgError('');
    setMode('edit');
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function startEditCourse(course: Course) {
    setEditingId(course.id);
    setForm(formFromCourse(course));
    setFormError('');
    setImgError('');
    setMode('edit');
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelEdit() {
    setMode('list');
    setEditingId(null);
    setFormError('');
    setImgError('');
  }

  function updateField<K extends keyof CourseFormState>(key: K, value: CourseFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateListItem(field: 'syllabus' | 'projects', idx: number, value: string) {
    setForm((prev) => {
      const next = [...prev[field]];
      next[idx] = value;
      return { ...prev, [field]: next };
    });
  }

  function addListItem(field: 'syllabus' | 'projects', max: number) {
    setForm((prev) => {
      if (prev[field].length >= max) return prev;
      return { ...prev, [field]: [...prev[field], ''] };
    });
  }

  function removeListItem(field: 'syllabus' | 'projects', idx: number) {
    setForm((prev) => {
      const next = prev[field].filter((_, i) => i !== idx);
      return { ...prev, [field]: next.length > 0 ? next : [''] };
    });
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImgError('');
    setImgBusy(true);
    try {
      const dataUrl = await processCourseImageFile(file);
      updateField('imageDataUrl', dataUrl);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : 'Could not process the image.');
    } finally {
      setImgBusy(false);
    }
  }

  async function handleSaveCourse(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const rawFee = Number(form.feeBdt);
    const rawDiscount = form.discountFeeBdt.trim() === '' ? 0 : Number(form.discountFeeBdt);
    const rawWeeks = Number(form.durationWeeks);

    if (Number.isNaN(rawFee) || rawFee < 0) {
      setFormError('Please enter a valid regular course fee (0 or higher).');
      return;
    }
    if (Number.isNaN(rawDiscount) || rawDiscount < 0) {
      setFormError('Please enter a valid discount price (leave empty for no discount).');
      return;
    }
    if (rawDiscount > 0 && rawDiscount >= rawFee) {
      setFormError('Discount price must be lower than the regular price (or leave it empty).');
      return;
    }

    const derivedSlug = editingId
      ? form.slug
      : sanitizeId(form.slug || form.title).slice(0, 80);

    const cleanSyllabus = form.syllabus.map((s) => s.trim()).filter(Boolean).slice(0, MAX_SYLLABUS);
    const cleanProjects = form.projects.map((p) => p.trim()).filter(Boolean).slice(0, MAX_PROJECTS);

    const parsed = courseInputSchema.safeParse({
      slug: derivedSlug,
      title: form.title,
      titleBn: form.titleBn.trim() || form.title.trim(),
      subtitle: form.subtitle,
      subtitleBn: form.subtitleBn,
      category: form.category,
      description: form.description,
      descriptionBn: form.descriptionBn.trim() || form.description.trim(),
      audience: form.audience,
      durationWeeks: Number.isFinite(rawWeeks) ? rawWeeks : 0,
      feeBdt: rawFee,
      discountFeeBdt: rawDiscount,
      mode: form.mode,
      imageKey: form.imageKey,
      imageDataUrl: form.imageDataUrl,
      syllabus: cleanSyllabus,
      projects: cleanProjects,
      isPublished: form.isPublished,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Please check all course fields.');
      return;
    }

    const docId = editingId || parsed.data.slug;
    if (!docId) {
      setFormError('Please enter a valid course title or ID.');
      return;
    }

    setSaving(true);
    try {
      const ref = doc(db, 'courses', docId);
      if (editingId) {
        await updateDoc(ref, {
          ...parsed.data,
          updatedAt: serverTimestamp(),
        });
        onStatusMsg(`Updated course "${parsed.data.title}".`);
      } else {
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          setFormError(`A course with ID "${docId}" already exists. Choose a different title or slug.`);
          setSaving(false);
          return;
        }
        await setDoc(ref, {
          ...parsed.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onStatusMsg(`Created new course "${parsed.data.title}".`);
      }

      await onRefreshPublic();
      setMode('list');
      setEditingId(null);
    } catch (err) {
      setFormError('Could not save the course right now. Please try again.');
      handleFirestoreError(err, editingId ? OperationType.UPDATE : OperationType.CREATE, `courses/${docId}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(course: Course) {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'courses', course.id), {
        isPublished: course.isPublished === false,
        updatedAt: serverTimestamp(),
      });
      await onRefreshPublic();
      onStatusMsg(
        course.isPublished === false
          ? `"${course.title}" is now visible on the website.`
          : `"${course.title}" is now hidden as a draft.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `courses/${course.id}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCourse(course: Course) {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'courses', course.id));
      setConfirmDeleteId(null);
      await onRefreshPublic();
      onStatusMsg(`Deleted course "${course.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courses/${course.id}`);
    } finally {
      setSaving(false);
    }
  }

  const previewPricing = getCoursePricing({
    feeBdt: Number(form.feeBdt) || 0,
    discountFeeBdt: form.discountFeeBdt.trim() === '' ? 0 : Number(form.discountFeeBdt) || 0,
  });
  const previewImage = form.imageDataUrl || COURSE_IMAGE_MAP[form.imageKey];

  return (
    <div ref={formTopRef} className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Manage Courses & Pricing
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Control course card image, title, subtitle, regular & discount price, duration, audience, syllabus modules, and hands-on projects.
          </p>
        </div>
        {mode === 'list' ? (
          <button
            type="button"
            onClick={startNewCourse}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add New Course
          </button>
        ) : (
          <button
            type="button"
            onClick={cancelEdit}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            Back to Course List
          </button>
        )}
      </div>

      {mode === 'edit' ? (
        <form onSubmit={(e) => void handleSaveCourse(e)} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Form Editor */}
          <div className={`xl:col-span-8 ${cardCls} p-6 space-y-6`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingId ? `Edit Course: ${form.title || editingId}` : 'Create New Course'}
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) => updateField('isPublished', e.target.checked)}
                  className="w-4 h-4 rounded accent-[#00d4ff]"
                />
                Published (visible on website)
              </label>
            </div>

            {formError && (
              <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-800 dark:text-rose-200">
                {formError}
              </div>
            )}

            {/* Course Card Image Upload & Preset Picker */}
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Course Card Image
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={imgBusy}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-60"
                >
                  {imgBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  Upload Custom Image (PNG/JPG)
                </button>
                {form.imageDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('imageDataUrl', '')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Use Preset Image
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  onChange={(e) => void handleImageUpload(e)}
                  className="hidden"
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Auto-cropped to 4:3 card ratio (max 5 MB).
                </span>
              </div>
              {imgError && <p className="text-xs text-rose-600 dark:text-rose-400">{imgError}</p>}

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-1">
                {COURSE_PRESET_IMAGES.map((preset) => {
                  const selected = !form.imageDataUrl && form.imageKey === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => {
                        updateField('imageKey', preset.key);
                        updateField('imageDataUrl', '');
                      }}
                      className={`group rounded-lg overflow-hidden border-2 transition-colors text-left ${
                        selected
                          ? 'border-[#00d4ff] ring-2 ring-[#00d4ff]/30'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={COURSE_IMAGE_MAP[preset.key]}
                        alt={preset.label}
                        className="w-full aspect-4/3 object-cover"
                      />
                      <span className="block px-1.5 py-1 text-[10px] font-medium text-slate-700 dark:text-slate-300 truncate bg-slate-50 dark:bg-slate-900">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Titles & Subtitles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className={labelCls}>
                <span>Course Title (English) *</span>
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: editingId ? prev.slug : sanitizeId(nextTitle).slice(0, 80),
                    }));
                  }}
                  placeholder="e.g. Frontend Web Development"
                  className={inputCls}
                />
              </label>

              <label className={labelCls}>
                <span>Course Title (Bangla)</span>
                <input
                  maxLength={160}
                  value={form.titleBn}
                  onChange={(e) => updateField('titleBn', e.target.value)}
                  placeholder="e.g. ফ্রন্টএন্ড ওয়েব ডেভেলপমেন্ট"
                  className={inputCls}
                />
              </label>

              <label className={labelCls}>
                <span>Subtitle (English — shown on card)</span>
                <input
                  maxLength={160}
                  value={form.subtitle}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  placeholder="e.g. Build modern responsive websites with React"
                  className={inputCls}
                />
              </label>

              <label className={labelCls}>
                <span>Subtitle (Bangla)</span>
                <input
                  maxLength={220}
                  value={form.subtitleBn}
                  onChange={(e) => updateField('subtitleBn', e.target.value)}
                  placeholder="e.g. HTML, CSS ও React দিয়ে ওয়েবসাইট তৈরি"
                  className={inputCls}
                />
              </label>

              {!editingId && (
                <label className={`${labelCls} sm:col-span-2`}>
                  <span>Course URL Slug / ID (auto-filled)</span>
                  <input
                    maxLength={80}
                    value={form.slug}
                    onChange={(e) => updateField('slug', sanitizeId(e.target.value))}
                    placeholder="e.g. frontend-web-development"
                    className={`${inputCls} font-mono text-xs`}
                  />
                </label>
              )}
            </div>

            {/* Descriptions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className={labelCls}>
                <span>Full Description (English) *</span>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Shown in the Course Details popup"
                  className={inputCls}
                />
              </label>

              <label className={labelCls}>
                <span>Full Description (Bangla)</span>
                <textarea
                  rows={3}
                  maxLength={700}
                  value={form.descriptionBn}
                  onChange={(e) => updateField('descriptionBn', e.target.value)}
                  placeholder="কোর্স ডিটেইলস পপআপে বাংলায় দেখাবে"
                  className={inputCls}
                />
              </label>
            </div>

            {/* Category, Mode, Duration, Audience */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className={labelCls}>
                <span>Category</span>
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value as CourseCategory)}
                  className={inputCls}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                <span>Mode</span>
                <select
                  value={form.mode}
                  onChange={(e) => updateField('mode', e.target.value as DeliveryMode)}
                  className={`${inputCls} capitalize`}
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </label>

              <label className={labelCls}>
                <span>Duration (Weeks) *</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={104}
                  value={form.durationWeeks}
                  onChange={(e) => updateField('durationWeeks', e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </label>

              <label className={labelCls}>
                <span>Audience *</span>
                <input
                  required
                  maxLength={80}
                  value={form.audience}
                  onChange={(e) => updateField('audience', e.target.value)}
                  placeholder="e.g. Ages 10–16"
                  className={inputCls}
                />
              </label>
            </div>

            {/* Pricing: Regular Price & Discount Price */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#07111f] border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Course Pricing (BDT)
                </h4>
                {previewPricing.hasDiscount && (
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Discount active: {previewPricing.discountPercent}% OFF (Save {formatBdt(previewPricing.regularFee - previewPricing.discountFee)})
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className={labelCls}>
                  <span>Regular Price (BDT) *</span>
                  <input
                    type="number"
                    required
                    min={0}
                    max={500000}
                    value={form.feeBdt}
                    onChange={(e) => updateField('feeBdt', e.target.value)}
                    placeholder="e.g. 8500"
                    className={`${inputCls} font-mono`}
                  />
                </label>

                <label className={labelCls}>
                  <span>Discount Price (BDT — optional)</span>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    value={form.discountFeeBdt}
                    onChange={(e) => updateField('discountFeeBdt', e.target.value)}
                    placeholder="Leave empty for no discount"
                    className={`${inputCls} font-mono`}
                  />
                </label>
              </div>
            </div>

            {/* Syllabus Modules */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Syllabus Modules ({form.syllabus.length}/{MAX_SYLLABUS})
                </p>
                {form.syllabus.length < MAX_SYLLABUS && (
                  <button
                    type="button"
                    onClick={() => addListItem('syllabus', MAX_SYLLABUS)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-[#00d4ff] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Module
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {form.syllabus.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400 w-6 shrink-0">
                      0{idx + 1}.
                    </span>
                    <input
                      maxLength={180}
                      value={item}
                      onChange={(e) => updateListItem('syllabus', idx, e.target.value)}
                      placeholder={`Module ${idx + 1} topic...`}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('syllabus', idx)}
                      aria-label={`Remove module ${idx + 1}`}
                      className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Hands-on Projects */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Hands-on Projects ({form.projects.length}/{MAX_PROJECTS})
                </p>
                {form.projects.length < MAX_PROJECTS && (
                  <button
                    type="button"
                    onClick={() => addListItem('projects', MAX_PROJECTS)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-[#00d4ff] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Project
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {form.projects.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-sky-600 dark:text-[#00d4ff] shrink-0" />
                    <input
                      maxLength={180}
                      value={item}
                      onChange={(e) => updateListItem('projects', idx, e.target.value)}
                      placeholder={`Project ${idx + 1} name...`}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => removeListItem('projects', idx)}
                      aria-label={`Remove project ${idx + 1}`}
                      className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={cancelEdit}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || imgBusy}
                className="px-5 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Save Course Changes' : 'Publish Course'}
              </button>
            </div>
          </div>

          {/* Right: Live Card Preview */}
          <div className="xl:col-span-4 space-y-3 xl:sticky xl:top-6">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Live Course Card Preview
            </p>
            <article className={`${cardCls} overflow-hidden flex flex-col justify-between shadow-sm`}>
              <div>
                <div className="relative aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={previewImage}
                    alt={form.title || 'Course preview'}
                    className="w-full h-full object-cover"
                  />
                  {!form.isPublished && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold bg-amber-500 text-[#0b1f3a] rounded-md">
                      Draft (Hidden)
                    </span>
                  )}
                </div>
                <div className="p-5 space-y-2.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {form.category} · <span className="capitalize">{form.mode}</span> ·{' '}
                    <span className="tabular-nums">{form.durationWeeks || '0'} weeks</span>
                  </p>
                  <h3 className="text-lg font-semibold text-[#0b1f3a] dark:text-white leading-snug">
                    {form.title || 'Course Title'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {form.subtitle || form.description || 'Short course subtitle or summary appears here.'}
                  </p>
                  {form.audience && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      For: <span className="font-medium text-slate-700 dark:text-slate-200">{form.audience}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                  <span className="font-mono text-base font-bold text-[#0b1f3a] dark:text-[#00d4ff] tabular-nums">
                    {formatBdt(previewPricing.effectiveFee)}
                  </span>
                  {previewPricing.hasDiscount && (
                    <>
                      <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                        {formatBdt(previewPricing.regularFee)}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        -{previewPricing.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
                <span className="px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg shrink-0">
                  Apply
                </span>
              </div>
            </article>
          </div>
        </form>
      ) : (
        /* Course List Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.length === 0 ? (
            <div className={`md:col-span-2 lg:col-span-3 ${cardCls} p-10 text-center space-y-3`}>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No courses found yet. Click &quot;Add New Course&quot; or initialize demo data above.
              </p>
            </div>
          ) : (
            courses.map((course) => {
              const pricing = getCoursePricing(course);
              const isHidden = course.isPublished === false;
              const confirmingDelete = confirmDeleteId === course.id;
              return (
                <article
                  key={course.id}
                  className={`${cardCls} overflow-hidden flex flex-col justify-between ${
                    isHidden ? 'opacity-75' : ''
                  }`}
                >
                  <div>
                    <div className="relative aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={resolveCourseImage(course)}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                      {isHidden && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold bg-amber-500 text-[#0b1f3a] rounded-md">
                          Draft (Hidden)
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {course.category} · <span className="capitalize">{course.mode}</span> · {course.durationWeeks} weeks
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                        {course.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {course.subtitle || course.description}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-2 pt-1">
                        <span className="font-mono text-sm font-bold text-[#0b1f3a] dark:text-[#00d4ff] tabular-nums">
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
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {course.syllabus.length} modules · {course.projects.length} projects · {course.audience || 'All'}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2">
                    {confirmingDelete ? (
                      <div className="flex items-center justify-between w-full gap-2">
                        <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
                          Delete course?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 rounded-md"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleDeleteCourse(course)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded-md hover:bg-rose-700 disabled:opacity-50"
                          >
                            Yes, Delete
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditCourse(course)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-md hover:bg-[#4be0ff]"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleTogglePublish(course)}
                            title={isHidden ? 'Publish to website' : 'Hide as draft'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            {isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {isHidden ? 'Show' : 'Hide'}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(course.id)}
                          aria-label={`Delete ${course.title}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
