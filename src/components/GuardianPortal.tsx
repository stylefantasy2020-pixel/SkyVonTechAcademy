import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { UserPen } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { resolveAvatarUrl } from '../lib/avatar';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatBdt } from '../lib/i18n';
import type { AttendanceRecord, Enrollment, GuardianLink, Notice, UserProfile } from '../lib/types';
import { ProfileAvatar } from './ProfileAvatar';

interface GuardianPortalProps {
  user: User;
  profile: UserProfile | null;
  notices: Notice[];
  onOpenProfile?: () => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const theadRowCls = 'bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300';

export function GuardianPortal({ user, profile, notices, onOpenProfile }: GuardianPortalProps) {
  const [linkCodeInput, setLinkCodeInput] = useState('');
  const [links, setLinks] = useState<GuardianLink[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [lnkSnap, enrSnap, attSnap] = await Promise.all([
        getDocs(query(collection(db, 'guardianLinks'), where('guardianUid', '==', user.uid), limit(10))),
        getDocs(query(collection(db, 'enrollments'), where('guardianUid', '==', user.uid), limit(25))),
        getDocs(query(collection(db, 'attendance'), where('guardianUid', '==', user.uid), limit(50))),
      ]);
      setLinks(lnkSnap.docs.map((d) => d.data() as GuardianLink));
      setEnrollments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) })));
      setAttendance(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'guardian-portal');
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleRequestLink(e: FormEvent) {
    e.preventDefault();
    setFeedback('');
    if (!user.emailVerified) {
      setFeedback('Please verify your Google email address before linking a student account.');
      return;
    }
    const code = linkCodeInput.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (code.length < 4 || code.length > 20) {
      setFeedback('Enter a valid guardian link code from the Student Portal.');
      return;
    }

    setBusy(true);
    try {
      const ref = doc(db, 'guardianLinks', code);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        setFeedback('Invalid or unavailable link code. Ask the student to confirm or generate a new open code.');
        return;
      }
      const data = snap.data() as GuardianLink;
      if (data.studentUid === user.uid) {
        setFeedback('You cannot link your own student code as a guardian.');
        return;
      }
      if (data.status !== 'open') {
        setFeedback('Invalid or unavailable link code. Ask the student to confirm or generate a new open code.');
        return;
      }
      await updateDoc(ref, {
        guardianUid: user.uid,
        guardianName: (profile?.displayName || user.displayName || 'Guardian').slice(0, 100),
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      setLinkCodeInput('');
      setFeedback('Link request sent. Waiting for student or admin approval.');
      await loadData();
    } catch (err) {
      const codeErr = (err as { code?: string })?.code;
      if (codeErr === 'permission-denied') {
        setFeedback('Invalid or unavailable link code. Ask the student to confirm or generate a new open code.');
        return;
      }
      handleFirestoreError(err, OperationType.UPDATE, `guardianLinks/${code}`);
    } finally {
      setBusy(false);
    }
  }

  const totalPresent = enrollments.reduce((s, e) => s + e.attendancePresent, 0);
  const totalSessions = enrollments.reduce((s, e) => s + e.attendanceTotal, 0);
  const totalFee = enrollments.reduce((s, e) => s + e.feeTotal, 0);
  const totalPaid = enrollments.reduce((s, e) => s + e.feePaid, 0);
  const totalDue = Math.max(0, totalFee - totalPaid);
  const attendancePct = totalSessions > 0 ? Math.round((totalPresent / totalSessions) * 100) : 0;

  const enrolledBatchCodes = new Set(enrollments.map((e) => e.batchCode.toUpperCase()));
  const guardianNotices = notices.filter((n) => {
    if (n.audience !== 'all' && n.audience !== 'guardians') return false;
    const code = (n.batchCode || 'ALL').toUpperCase();
    return code === 'ALL' || enrolledBatchCodes.has(code);
  });

  if (loading) {
    return (
      <div className="space-y-4">
        <div className={`h-24 ${cardCls} animate-pulse`} />
        <div className={`h-64 ${cardCls} animate-pulse`} />
      </div>
    );
  }

  const displayName = (
    profile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Guardian'
  ).trim();

  return (
    <div className="space-y-8">
      <div className="bg-[#0b1f3a] dark:bg-[#0d1c32] border border-[#163156] dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <ProfileAvatar
            name={displayName}
            photoUrl={resolveAvatarUrl(profile, user.photoURL)}
            size="lg"
            className="ring-2 ring-[#00d4ff]/40"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#00d4ff]">Personal Guardian Portal</p>
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
              Welcome, {displayName}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              {user.email} · {links.length > 0 ? `${links.length} linked student request(s)` : 'Ready to link student account'}
            </p>
          </div>
        </div>
        {onOpenProfile && (
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <UserPen className="w-3.5 h-3.5 text-[#00d4ff]" />
            Edit Profile
          </button>
        )}
      </div>

      <div className={`${cardCls} p-6`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Link a Student Account</h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Enter the code displayed inside your child&apos;s Student Portal to request access to attendance, hybrid class mode, and fee updates.
        </p>

        <form onSubmit={handleRequestLink} className="mt-4 flex flex-col sm:flex-row gap-3 max-w-lg">
          <input
            type="text"
            value={linkCodeInput}
            onChange={(e) => setLinkCodeInput(e.target.value)}
            placeholder="e.g. SKY-A1B21234"
            maxLength={20}
            className="flex-1 px-3.5 py-2 text-sm font-mono uppercase bg-slate-50 dark:bg-[#07111f] text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {busy ? 'Sending...' : 'Request Link'}
          </button>
        </form>

        {feedback && <p className="text-sm text-sky-700 dark:text-[#00d4ff] font-medium mt-3">{feedback}</p>}

        {links.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {links.map((lnk) => (
              <div key={lnk.linkCode} className="py-2.5 flex items-center justify-between text-sm">
                <span className="text-slate-700 dark:text-slate-300">
                  Student: <strong className="text-slate-900 dark:text-white">{lnk.studentName}</strong> ·{' '}
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{lnk.linkCode}</span>
                </span>
                <span
                  className={`text-xs font-medium capitalize ${
                    lnk.status === 'approved'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : lnk.status === 'pending'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {lnk.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Linked Enrollments</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{enrollments.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Attendance Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-[#00d4ff] mt-1">
            {totalSessions > 0 ? `${attendancePct}%` : '—'}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Paid</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{formatBdt(totalPaid)}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Remaining Due</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{formatBdt(totalDue)}</p>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Student Courses & Fee Status</h2>
        <div className={`overflow-x-auto ${cardCls}`}>
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className={theadRowCls}>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Course & Batch</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Paid / Total</th>
                <th className="py-3 px-4 text-right">Fee Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                    No linked student enrollments visible yet. Once approved and synced by the academy admin, records appear here automatically.
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => (
                  <tr key={enr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">{enr.studentName}</td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {enr.courseTitle} · <span className="font-mono text-xs">{enr.batchCode}</span>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-slate-600 dark:text-slate-300">{enr.mode}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {enr.attendancePresent}/{enr.attendanceTotal}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {formatBdt(enr.feePaid)} / {formatBdt(enr.feeTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium capitalize">
                      <span
                        className={
                          enr.feeStatus === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : enr.feeStatus === 'partial'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }
                      >
                        {enr.feeStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Class Attendance</h2>
          <div className={`overflow-x-auto ${cardCls}`}>
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className={theadRowCls}>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Topic</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {attendance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                      No attendance sessions recorded yet.
                    </td>
                  </tr>
                ) : (
                  attendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">{rec.sessionDate}</td>
                      <td className="py-3 px-4 text-slate-900 dark:text-white">{rec.sessionTopic}</td>
                      <td className="py-3 px-4 capitalize text-slate-600 dark:text-slate-300">{rec.sessionMode}</td>
                      <td className="py-3 px-4 text-right font-medium capitalize">
                        <span
                          className={
                            rec.status === 'present'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : rec.status === 'late'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-4 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Guardian Notices</h2>
          <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {guardianNotices.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No guardian notices yet.</div>
            ) : (
              guardianNotices.map((n) => (
                <div key={n.id} className="p-4 space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
