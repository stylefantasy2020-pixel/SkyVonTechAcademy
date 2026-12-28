import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Check, Copy, ExternalLink, UserPen, Video } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { resolveAvatarUrl } from '../lib/avatar';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatBdt } from '../lib/i18n';
import {
  generateGuardianLinkCode,
  type Admission,
  type AttendanceRecord,
  type Batch,
  type Enrollment,
  type GuardianLink,
  type Notice,
  type UserProfile,
} from '../lib/types';
import { ProfileAvatar } from './ProfileAvatar';

interface StudentPortalProps {
  user: User;
  profile: UserProfile | null;
  batches: Batch[];
  notices: Notice[];
  onOpenProfile?: () => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const theadRowCls = 'bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300';

export function StudentPortal({ user, profile, batches, notices, onOpenProfile }: StudentPortalProps) {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [links, setLinks] = useState<GuardianLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busyCode, setBusyCode] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [enrSnap, attSnap, admSnap, lnkSnap] = await Promise.all([
        getDocs(query(collection(db, 'enrollments'), where('studentUid', '==', user.uid), limit(25))),
        getDocs(query(collection(db, 'attendance'), where('studentUid', '==', user.uid), limit(50))),
        getDocs(query(collection(db, 'admissions'), where('applicantUid', '==', user.uid), limit(25))),
        getDocs(query(collection(db, 'guardianLinks'), where('studentUid', '==', user.uid), limit(10))),
      ]);

      setEnrollments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) })));
      setAttendance(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) })));
      setAdmissions(admSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Admission, 'id'>) })));
      setLinks(lnkSnap.docs.map((d) => d.data() as GuardianLink));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'student-portal');
    } finally {
      setLoading(false);
    }
  }, [user.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeLink = links[0] || null;
  const studentCode = profile?.studentCode || '';

  async function handleCreateLinkCode() {
    setBusyCode(true);
    try {
      const cleanCode = generateGuardianLinkCode();
      await setDoc(doc(db, 'guardianLinks', cleanCode), {
        linkCode: cleanCode,
        studentUid: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(0, 100),
        guardianUid: '',
        guardianName: '',
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'guardianLinks');
    } finally {
      setBusyCode(false);
    }
  }

  async function handleLinkAction(link: GuardianLink, nextStatus: 'approved' | 'revoked' | 'open') {
    setBusyCode(true);
    try {
      const payload =
        nextStatus === 'open'
          ? {
              status: 'open' as const,
              guardianUid: '',
              guardianName: '',
              updatedAt: serverTimestamp(),
            }
          : {
              status: nextStatus,
              updatedAt: serverTimestamp(),
            };
      await updateDoc(doc(db, 'guardianLinks', link.linkCode), payload);
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `guardianLinks/${link.linkCode}`);
    } finally {
      setBusyCode(false);
    }
  }

  function handleCopyCode(code: string) {
    void navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const totalPresent = enrollments.reduce((sum, e) => sum + e.attendancePresent, 0);
  const totalSessions = enrollments.reduce((sum, e) => sum + e.attendanceTotal, 0);
  const attendancePct = totalSessions > 0 ? Math.round((totalPresent / totalSessions) * 100) : 0;

  const enrolledBatchCodes = new Set(enrollments.map((e) => e.batchCode.toUpperCase()));
  const studentNotices = notices.filter((n) => {
    if (n.audience !== 'all' && n.audience !== 'students') return false;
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
    'Student'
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
            <p className="text-xs font-medium text-[#00d4ff]">Personal Student Portal</p>
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
              Welcome, {displayName}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              Student ID: <span className="font-mono text-white">{studentCode}</span> · {user.email}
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

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Enrollments</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{enrollments.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Attendance Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-[#00d4ff] mt-1">
            {totalSessions > 0 ? `${attendancePct}%` : '—'}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Admission Applications</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{admissions.length}</p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Guardian Link</p>
          <p className="text-base font-semibold text-slate-900 dark:text-white mt-1.5 capitalize">
            {activeLink ? activeLink.status : 'Not generated'}
          </p>
        </div>
      </div>

      <div className={`${cardCls} p-6 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Guardian Link Code</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Share this code with your parent or guardian so they can request read-only access to your attendance and fee status.
          </p>
          {activeLink && activeLink.status === 'pending' && (
            <p className="text-sm text-amber-700 dark:text-amber-400 font-medium pt-1">
              Pending link request from {activeLink.guardianName || 'Guardian'}.
            </p>
          )}
          {activeLink && activeLink.status === 'approved' && (
            <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium pt-1">
              Linked with {activeLink.guardianName || 'Guardian'} (Admin sync enables live enrollment view).
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!activeLink ? (
            <button
              type="button"
              disabled={busyCode}
              onClick={() => void handleCreateLinkCode()}
              className="px-4 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 transition-colors"
            >
              Generate Link Code
            </button>
          ) : (
            <>
              <span className="px-3.5 py-2 font-mono text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-[#00d4ff] rounded-lg">
                {activeLink.linkCode}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCode(activeLink.linkCode)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {activeLink.status === 'pending' && (
                <button
                  type="button"
                  disabled={busyCode}
                  onClick={() => void handleLinkAction(activeLink, 'approved')}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
                >
                  Approve
                </button>
              )}
              {activeLink.status === 'approved' && (
                <button
                  type="button"
                  disabled={busyCode}
                  onClick={() => void handleLinkAction(activeLink, 'revoked')}
                  className="px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 rounded-lg hover:bg-rose-100"
                >
                  Revoke
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Enrolled Hybrid Batches</h2>
        {enrollments.length === 0 ? (
          <div className={`${cardCls} p-8 text-sm text-slate-600 dark:text-slate-300`}>
            No active batch enrollments yet. Once the academy approves your admission, your hybrid class links and room details will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {enrollments.map((enr) => {
              const batch = batches.find((b) => b.id === enr.batchId);
              const due = Math.max(0, enr.feeTotal - enr.feePaid);
              return (
                <div key={enr.id} className={`${cardCls} p-6 space-y-4`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{enr.batchCode}</span> · <span className="capitalize">{enr.mode}</span>
                      </p>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">{enr.courseTitle}</h3>
                    </div>
                    <span className="text-xs font-medium capitalize text-sky-700 dark:text-[#00d4ff]">{enr.status}</span>
                  </div>

                  {batch && (
                    <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <p>Schedule: {batch.scheduleText}</p>
                      <p>Location: {batch.campusRoom || 'Online Live Room'} · Instructor: {batch.instructorName}</p>
                      {batch.nextClassLabel && <p>Next class: {batch.nextClassLabel}</p>}
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Fee Status</p>
                      <p className="font-semibold text-slate-900 dark:text-white capitalize mt-0.5">{enr.feeStatus}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Paid / Due</p>
                      <p className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold mt-0.5">
                        {formatBdt(enr.feePaid)} / {formatBdt(due)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Attendance</p>
                      <p className="font-mono tabular-nums text-slate-900 dark:text-white font-semibold mt-0.5">
                        {enr.attendancePresent}/{enr.attendanceTotal}
                      </p>
                    </div>
                  </div>

                  {batch && (batch.liveMeetingUrl || batch.recordedPlaylistUrl) && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {batch.liveMeetingUrl && (
                        <a
                          href={batch.liveMeetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
                        >
                          <Video className="w-3.5 h-3.5" />
                          Join Live Class
                        </a>
                      )}
                      {batch.recordedPlaylistUrl && (
                        <a
                          href={batch.recordedPlaylistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Recorded Classes
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Attendance History</h2>
        <div className={`overflow-x-auto ${cardCls}`}>
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className={theadRowCls}>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Batch</th>
                <th className="py-3 px-4">Session Topic</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {attendance.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                    No attendance sessions logged yet.
                  </td>
                </tr>
              ) : (
                attendance.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">{rec.sessionDate}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-900 dark:text-[#00d4ff]">{rec.batchCode}</td>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">My Admission Applications</h2>
          <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {admissions.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">You have not submitted any admission applications yet.</div>
            ) : (
              admissions.map((adm) => (
                <div key={adm.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{adm.courseTitle}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                      Mode: {adm.preferredMode} · {adm.phone}
                    </p>
                  </div>
                  <span className="text-xs font-medium capitalize text-sky-700 dark:text-[#00d4ff]">{adm.status}</span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Student Notices</h2>
          <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {studentNotices.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No notices right now.</div>
            ) : (
              studentNotices.map((n) => (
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
