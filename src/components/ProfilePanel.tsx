import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { BookOpenCheck, Check, Copy, Mail, Phone, ShieldCheck, UserCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { instructorRequestSchema, type Instructor, type Language, type UserProfile, type UserRole } from '../lib/types';
import { ProfileAvatar } from './ProfileAvatar';

interface ProfilePanelProps {
  user: User;
  profile: UserProfile | null;
  isAdmin: boolean;
  isInstructor: boolean;
  instructorRecord: Instructor | null;
  onProfileUpdated: (updated: UserProfile) => void;
  onInstructorUpdated: (updated: Instructor | null) => void;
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
  onProfileUpdated,
  onInstructorUpdated,
  onOpenInstructorPortal,
  onRoleNavigate,
}: ProfilePanelProps) {
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user.displayName || user.email?.split('@')[0] || '',
  );
  const [phone, setPhone] = useState(profile?.phone || '');
  const [role, setRole] = useState<UserRole>(profile?.role || 'student');
  const [preferredLang, setPreferredLang] = useState<Language>(profile?.preferredLang || 'en');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const [specialization, setSpecialization] = useState(instructorRecord?.specialization || '');
  const [reqBusy, setReqBusy] = useState(false);
  const [reqMsg, setReqMsg] = useState('');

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
  const studentCode = profile?.studentCode || '';
  const roleLabel = isAdmin
    ? 'Admin'
    : isInstructor
      ? 'Approved Instructor'
      : role === 'guardian'
        ? 'Guardian'
        : 'Student';

  async function handleRequestInstructor(e: FormEvent) {
    e.preventDefault();
    setReqMsg('');
    if (!user.email) {
      setReqMsg('A verified Google email is required to request instructor access.');
      return;
    }
    const parsed = instructorRequestSchema.safeParse({ specialization });
    if (!parsed.success) {
      setReqMsg(parsed.error.issues[0]?.message || 'Specialization must be under 120 characters.');
      return;
    }

    setReqBusy(true);
    try {
      const ref = doc(db, 'instructors', user.uid);
      await setDoc(ref, {
        uid: user.uid,
        displayName: effectiveName.slice(0, 100),
        email: user.email,
        specialization: parsed.data.specialization,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const snap = await getDoc(ref);
      if (snap.exists()) onInstructorUpdated(snap.data() as Instructor);
      setReqMsg('Request sent! Once the admin approves your account, the Instructor Portal will unlock.');
    } catch (err) {
      setReqMsg('Could not submit request. Please make sure your email is verified and try again.');
      handleFirestoreError(err, OperationType.CREATE, `instructors/${user.uid}`);
    } finally {
      setReqBusy(false);
    }
  }

  function handleCopyCode() {
    if (!studentCode) return;
    void navigator.clipboard.writeText(studentCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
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
          <ProfileAvatar
            name={effectiveName}
            photoUrl={user.photoURL}
            size="xl"
            className="ring-4 ring-[#00d4ff]/30"
          />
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

      {/* Instructor Portal Access Card */}
      {!isAdmin && (
        <div className={`${cardCls} p-6 space-y-4`}>
          <div className="flex items-start gap-3">
            <BookOpenCheck className="w-5 h-5 text-sky-600 dark:text-[#00d4ff] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Instructor Portal Access
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Teachers and mentors can request access here. After the academy admin approves your account, you can log in directly to the Instructor Portal.
              </p>
            </div>
          </div>

          {reqMsg && (
            <div className="px-4 py-3 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-lg text-sm text-sky-900 dark:text-sky-200">
              {reqMsg}
            </div>
          )}

          {isInstructor ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                Approved Instructor ({instructorRecord?.specialization || 'Faculty'}) — access active.
              </p>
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
          ) : instructorRecord?.status === 'pending' ? (
            <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-900 dark:text-amber-200">
              Your instructor request is <strong>pending admin approval</strong>. Once approved in Admin Workspace, your Instructor Portal tab will appear automatically.
            </div>
          ) : instructorRecord?.status === 'suspended' ? (
            <div className="px-4 py-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-lg text-sm text-rose-800 dark:text-rose-200">
              Your instructor access is currently suspended. Please contact the SkyVon academy admin.
            </div>
          ) : (
            <form onSubmit={handleRequestInstructor} className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                maxLength={120}
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="Your teaching area (e.g. Web Development, Robotics)"
                className={`flex-1 ${inputCls}`}
              />
              <button
                type="submit"
                disabled={reqBusy}
                className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {reqBusy ? 'Sending...' : 'Request Instructor Access'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
