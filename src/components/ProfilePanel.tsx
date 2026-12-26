import { doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import {
  BookOpenCheck,
  Camera,
  Check,
  Copy,
  Loader2,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { processAvatarFile, resolveAvatarUrl } from '../lib/avatar';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { Course, Instructor, Language, UserProfile, UserRole } from '../lib/types';
import { ProfileAvatar } from './ProfileAvatar';

interface ProfilePanelProps {
  user: User;
  profile: UserProfile | null;
  isAdmin: boolean;
  isInstructor: boolean;
  instructorRecord: Instructor | null;
  courses: Course[];
  onProfileUpdated: (updated: UserProfile) => void;
  onOpenInstructorPortal?: () => void;
  onRoleNavigate?: (role: UserRole) => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const inputCls =
  'w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#07111f] text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';

export function ProfilePanel({
  user,
  profile,
  isAdmin,
  isInstructor,
  instructorRecord,
  courses,
  onProfileUpdated,
  onOpenInstructorPortal,
  onRoleNavigate,
}: ProfilePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user.displayName || user.email?.split('@')[0] || '',
  );
  const [phone, setPhone] = useState(profile?.phone || '');
  const [role, setRole] = useState<UserRole>(profile?.role || 'student');
  const [preferredLang, setPreferredLang] = useState<Language>(profile?.preferredLang || 'en');

  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user.displayName || user.email?.split('@')[0] || '');
    setPhone(profile?.phone || '');
    setRole(profile?.role || 'student');
    setPreferredLang(profile?.preferredLang || 'en');
  }, [profile, user]);

  const effectiveName = (
    profile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Member'
  ).trim();
  const hasCustomPhoto = Boolean(profile?.photoDataUrl && profile.photoDataUrl.length > 0);
  const effectivePhotoUrl = resolveAvatarUrl(profile, user.photoURL);
  const studentCode = profile?.studentCode || '';
  const roleLabel = isAdmin
    ? 'Admin'
    : isInstructor
      ? 'Instructor'
      : role === 'guardian'
        ? 'Guardian'
        : 'Student';

  const assignedCourseTitles = (instructorRecord?.assignedCourseIds || []).map(
    (cid) => courses.find((c) => c.id === cid)?.title || cid,
  );

  function handleCopyCode() {
    if (!studentCode) return;
    void navigator.clipboard.writeText(studentCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function handlePhotoSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoStatus(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await processAvatarFile(file);
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        photoDataUrl: dataUrl,
        updatedAt: serverTimestamp(),
      });
      const updatedSnap = await getDoc(userRef);
      if (updatedSnap.exists()) {
        onProfileUpdated(updatedSnap.data() as UserProfile);
      } else if (profile) {
        onProfileUpdated({ ...profile, photoDataUrl: dataUrl });
      }
      setPhotoStatus({ type: 'ok', text: 'Profile photo updated!' });
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.includes('Firestore')
          ? err.message
          : 'Could not upload photo right now. Please try another PNG or JPG file.';
      setPhotoStatus({ type: 'err', text: msg });
      if (!(err instanceof Error) || err.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleResetPhoto() {
    setPhotoStatus(null);
    setPhotoBusy(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        photoDataUrl: '',
        updatedAt: serverTimestamp(),
      });
      const updatedSnap = await getDoc(userRef);
      if (updatedSnap.exists()) {
        onProfileUpdated(updatedSnap.data() as UserProfile);
      } else if (profile) {
        onProfileUpdated({ ...profile, photoDataUrl: '' });
      }
      setPhotoStatus({ type: 'ok', text: 'Switched back to your Gmail profile photo.' });
    } catch (err) {
      setPhotoStatus({ type: 'err', text: 'Could not reset photo right now. Please try again.' });
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSavedMsg('');
    setErrorMsg('');

    const cleanName = displayName.trim().slice(0, 100);
    const cleanPhone = phone.trim().slice(0, 32);

    if (cleanName.length < 1) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        displayName: cleanName,
        phone: cleanPhone,
        role,
        preferredLang,
        updatedAt: serverTimestamp(),
      });
      const updatedSnap = await getDoc(userRef);
      if (updatedSnap.exists()) {
        const updatedProfile = updatedSnap.data() as UserProfile;
        onProfileUpdated(updatedProfile);
        setSavedMsg(`Saved! Your portal is now personalized for ${updatedProfile.displayName}.`);
        if (profile && profile.role !== role && !isAdmin && onRoleNavigate) {
          onRoleNavigate(role);
        }
      }
    } catch (err) {
      setErrorMsg('Could not save your profile right now. Please try again.');
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Personal Profile Summary Card */}
      <div className={`${cardCls} overflow-hidden`}>
        <div className="bg-[#0b1f3a] dark:bg-[#060f1d] px-6 py-8 flex flex-col sm:flex-row sm:items-center gap-5 border-b border-slate-200/10">
          <div className="relative shrink-0 self-start sm:self-center">
            <ProfileAvatar
              name={effectiveName}
              photoUrl={effectivePhotoUrl}
              size="xl"
              className="ring-4 ring-[#00d4ff]/30"
            />
            <button
              type="button"
              disabled={photoBusy || !profile}
              onClick={() => fileInputRef.current?.click()}
              title="Upload PNG or JPG photo"
              aria-label="Upload profile photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#00d4ff] text-[#0b1f3a] hover:bg-[#4be0ff] disabled:opacity-60 border-2 border-[#0b1f3a] dark:border-[#060f1d] flex items-center justify-center shadow-md transition-colors"
            >
              {photoBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              onChange={(e) => void handlePhotoSelected(e)}
              className="hidden"
            />
          </div>

          <div className="min-w-0 space-y-1.5 flex-1">
            <h1 className="text-2xl font-bold text-white truncate">
              {effectiveName}
            </h1>
            <p className="text-sm text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#00d4ff]" />
                {user.email}
              </span>
              {profile?.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#00d4ff]" />
                  {profile.phone}
                </span>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00d4ff]">
                {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                {roleLabel} Account
              </span>
              {studentCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors"
                >
                  ID: {studentCode}
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={photoBusy || !profile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] hover:bg-[#4be0ff] disabled:opacity-60 rounded-lg transition-colors"
              >
                {photoBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Upload Photo (PNG/JPG)
              </button>
              {hasCustomPhoto && (
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => void handleResetPhoto()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 disabled:opacity-60 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Use Gmail Photo
                </button>
              )}
              <span className="text-[11px] text-slate-400">
                {hasCustomPhoto
                  ? 'Custom photo active across your portal'
                  : 'Using Gmail photo by default (PNG/JPG up to 5 MB)'}
              </span>
            </div>

            {photoStatus && (
              <p
                className={`text-xs font-medium pt-1 animate-fade-in ${
                  photoStatus.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {photoStatus.text}
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Each SkyVon member has a separate personal profile and private portal dashboard.
          </span>
          <span className="font-mono text-slate-500 dark:text-slate-500">
            Account ID: {user.uid.slice(0, 8)}...
          </span>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSave} className={`${cardCls} p-6 space-y-5`}>
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Edit Personal Profile
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Update your name, contact number, and default portal view. Changes appear across your entire portal.
          </p>
        </div>

        {savedMsg && (
          <div className="px-4 py-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg text-sm text-emerald-800 dark:text-emerald-200 animate-fade-in">
            {savedMsg}
          </div>
        )}
        {errorMsg && (
          <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-800 dark:text-rose-200 animate-fade-in">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Full Name (shown on your portal)
            </span>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Enter your full name"
              className={inputCls}
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Phone Number
            </span>
            <input
              type="tel"
              maxLength={32}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 017XXXXXXXX"
              className={inputCls}
            />
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Default Portal Account Type
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={inputCls}
            >
              <option value="student">Student</option>
              <option value="guardian">Guardian / Parent</option>
            </select>
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred Language
            </span>
            <select
              value={preferredLang}
              onChange={(e) => setPreferredLang(e.target.value as Language)}
              className={inputCls}
            >
              <option value="en">English</option>
              <option value="bn">বাংলা (Bangla)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Email address ({user.email}) is linked to your Google login.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving Profile...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Read-only Instructor Assignment Card (only shown when admin has provisioned this Gmail) */}
      {!isAdmin && instructorRecord && (
        <div className={`${cardCls} p-6 space-y-4`}>
          <div className="flex items-start gap-3">
            <BookOpenCheck className="w-5 h-5 text-sky-600 dark:text-[#00d4ff] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Instructor Access
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {instructorRecord.specialization || 'Faculty Instructor'} · Managed by SkyVon Admin
              </p>
            </div>
          </div>

          {isInstructor ? (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {assignedCourseTitles.map((title) => (
                  <span
                    key={title}
                    className="px-2.5 py-1 text-xs font-medium bg-sky-50 dark:bg-[#00d4ff]/10 text-sky-800 dark:text-[#00d4ff] rounded-md"
                  >
                    {title}
                  </span>
                ))}
              </div>
              {onOpenInstructorPortal && (
                <button
                  type="button"
                  onClick={onOpenInstructorPortal}
                  className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
                >
                  Open Instructor Portal
                </button>
              )}
            </div>
          ) : (
            <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-800 dark:text-rose-200">
              Your instructor access is currently suspended. Please contact the SkyVon academy admin.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
