import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BookOpenCheck, ExternalLink, UserPen, Video } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { resolveAvatarUrl } from '../lib/avatar';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { addDaysFromToday, formatNoticeExpiry, getLocalTodayStr } from '../lib/notice-utils';
import {
  attendanceInputSchema,
  isTrustedMeetingUrl,
  isTrustedRecordingUrl,
  noticeInputSchema,
  type AttendanceRecord,
  type AttendanceStatus,
  type Batch,
  type Course,
  type Enrollment,
  type Instructor,
  type Notice,
  type NoticeAudience,
  type UserProfile,
} from '../lib/types';
import { ProfileAvatar } from './ProfileAvatar';

type InstructorTab = 'batches' | 'attendance' | 'students' | 'notices';

interface InstructorPortalProps {
  user: User;
  profile: UserProfile | null;
  isAdmin: boolean;
  instructorRecord: Instructor | null;
  courses: Course[];
  batches: Batch[];
  notices: Notice[];
  onRefreshPublic: () => Promise<void>;
  onOpenProfile?: () => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const inputCls =
  'w-full px-3 py-2 text-sm bg-white dark:bg-[#07111f] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';
const theadRowCls =
  'bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300';

export function InstructorPortal({
  user,
  profile,
  isAdmin,
  instructorRecord,
  courses,
  batches,
  notices,
  onRefreshPublic,
  onOpenProfile,
}: InstructorPortalProps) {
  const validTabs: InstructorTab[] = ['batches', 'attendance', 'students', 'notices'];
  const [tab, setTab] = useState<InstructorTab>(() => {
    try {
      const saved = sessionStorage.getItem('skyvon-instructor-tab') as InstructorTab | null;
      if (saved && validTabs.includes(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'batches';
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('skyvon-instructor-tab', tab);
    } catch {
      // ignore storage errors
    }
  }, [tab]);

  const assignedCourseIds = useMemo(
    () => (Array.isArray(instructorRecord?.assignedCourseIds) ? instructorRecord.assignedCourseIds : []),
    [instructorRecord],
  );
  const assignedKey = assignedCourseIds.join(',');

  const visibleBatches = useMemo(
    () => (isAdmin ? batches : batches.filter((b) => assignedCourseIds.includes(b.courseId))),
    [isAdmin, batches, assignedCourseIds],
  );
  const assignedCourseTitles = useMemo(
    () =>
      isAdmin
        ? ['All Academy Courses']
        : assignedCourseIds.map((cid) => courses.find((c) => c.id === cid)?.title || cid),
    [isAdmin, assignedCourseIds, courses],
  );

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Batch class link editing state
  const [editingBatchId, setEditingBatchId] = useState('');
  const [editMeetUrl, setEditMeetUrl] = useState('');
  const [editPlaylistUrl, setEditPlaylistUrl] = useState('');
  const [editNextLabel, setEditNextLabel] = useState('');

  // Attendance form state
  const [aEnrollId, setAEnrollId] = useState('');
  const [aDate, setADate] = useState(() => new Date().toISOString().slice(0, 10));
  const [aTopic, setATopic] = useState('');
  const [aMode, setAMode] = useState<'offline' | 'online'>('offline');
  const [aStatus, setAStatus] = useState<AttendanceStatus>('present');
  const [aNote, setANote] = useState('');

  // Notice form state
  const [nTitle, setNTitle] = useState('');
  const [nTitleBn, setNTitleBn] = useState('');
  const [nBody, setNBody] = useState('');
  const [nBodyBn, setNBodyBn] = useState('');
  const [nAudience, setNAudience] = useState<NoticeAudience>('all');
  const [nBatchId, setNBatchId] = useState('');
  const [nExpiresDate, setNExpiresDate] = useState('');

  const visibleBatchCodes = useMemo(
    () => new Set(visibleBatches.map((b) => b.batchCode.toUpperCase())),
    [visibleBatches],
  );
  const visibleNotices = useMemo(
    () =>
      isAdmin
        ? notices
        : notices.filter((n) => {
            const code = (n.batchCode || 'ALL').toUpperCase();
            return code === 'ALL' || visibleBatchCodes.has(code);
          }),
    [isAdmin, notices, visibleBatchCodes],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const courseIds = assignedKey ? assignedKey.split(',') : [];
      if (!isAdmin && courseIds.length === 0) {
        setEnrollments([]);
        setAttendance([]);
        return;
      }

      if (isAdmin) {
        const [enrSnap, attSnap] = await Promise.all([
          getDocs(query(collection(db, 'enrollments'), limit(100))),
          getDocs(query(collection(db, 'attendance'), limit(100))),
        ]);
        setEnrollments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) })));
        setAttendance(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) })));
        return;
      }

      const uniqueCourseIds = Array.from(new Set(courseIds)).filter(Boolean).slice(0, 24);
      const [enrSnaps, attSnaps] = await Promise.all([
        Promise.all(
          uniqueCourseIds.map((cid) =>
            getDocs(query(collection(db, 'enrollments'), where('courseId', '==', cid), limit(100))),
          ),
        ),
        Promise.all(
          uniqueCourseIds.map((cid) =>
            getDocs(query(collection(db, 'attendance'), where('courseId', '==', cid), limit(100))),
          ),
        ),
      ]);

      const enrMap = new Map<string, Enrollment>();
      for (const snap of enrSnaps) {
        for (const d of snap.docs) {
          enrMap.set(d.id, { id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) });
        }
      }
      const attMap = new Map<string, AttendanceRecord>();
      for (const snap of attSnaps) {
        for (const d of snap.docs) {
          attMap.set(d.id, { id: d.id, ...(d.data() as Omit<AttendanceRecord, 'id'>) });
        }
      }

      setEnrollments(Array.from(enrMap.values()));
      setAttendance(Array.from(attMap.values()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'instructor-portal');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, assignedKey]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!aEnrollId && enrollments.length > 0) setAEnrollId(enrollments[0].id);
  }, [enrollments, aEnrollId]);

  useEffect(() => {
    if (!isAdmin && visibleBatches.length > 0 && !visibleBatches.some((b) => b.id === nBatchId)) {
      setNBatchId(visibleBatches[0].id);
    }
  }, [isAdmin, visibleBatches, nBatchId]);

  function startEditBatch(b: Batch) {
    setEditingBatchId(b.id);
    setEditMeetUrl(b.liveMeetingUrl || '');
    setEditPlaylistUrl(b.recordedPlaylistUrl || '');
    setEditNextLabel(b.nextClassLabel || '');
    setStatusMsg('');
  }

  async function handleSaveBatchLinks(e: FormEvent, batch: Batch) {
    e.preventDefault();
    const meet = editMeetUrl.trim();
    const playlist = editPlaylistUrl.trim();
    if (!isTrustedMeetingUrl(meet)) {
      setStatusMsg('Live Meeting URL must be a trusted link (Google Meet, Zoom, Microsoft Teams, or Jitsi).');
      return;
    }
    if (!isTrustedRecordingUrl(playlist)) {
      setStatusMsg('Recorded Playlist URL must be a trusted link (YouTube, Vimeo, Google Drive, or Classroom).');
      return;
    }

    setBusy(true);
    setStatusMsg('');
    try {
      await updateDoc(doc(db, 'batches', batch.id), {
        liveMeetingUrl: meet.slice(0, 240),
        recordedPlaylistUrl: playlist.slice(0, 240),
        nextClassLabel: editNextLabel.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
      setEditingBatchId('');
      await onRefreshPublic();
      setStatusMsg(`Updated class links for batch ${batch.batchCode}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `batches/${batch.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogAttendance(e: FormEvent) {
    e.preventDefault();
    const enr = enrollments.find((x) => x.id === aEnrollId);
    if (!enr) return;

    const parsed = attendanceInputSchema.safeParse({
      enrollmentId: enr.id,
      sessionDate: aDate,
      sessionTopic: aTopic,
      sessionMode: aMode,
      status: aStatus,
      note: aNote,
    });

    if (!parsed.success) {
      setStatusMsg(parsed.error.issues[0]?.message || 'Invalid attendance input.');
      return;
    }

    setBusy(true);
    setStatusMsg('');
    try {
      await addDoc(collection(db, 'attendance'), {
        ...parsed.data,
        courseId: enr.courseId,
        batchId: enr.batchId,
        batchCode: enr.batchCode,
        studentUid: enr.studentUid,
        studentName: enr.studentName,
        guardianUid: enr.guardianUid,
        recordedByUid: user.uid,
        createdAt: serverTimestamp(),
      });

      const isPresent = aStatus === 'present' || aStatus === 'late';
      await updateDoc(doc(db, 'enrollments', enr.id), {
        attendancePresent: enr.attendancePresent + (isPresent ? 1 : 0),
        attendanceTotal: enr.attendanceTotal + 1,
        updatedAt: serverTimestamp(),
      });

      setATopic('');
      setANote('');
      await loadData();
      setStatusMsg(`Recorded ${aStatus} (${aMode}) for ${enr.studentName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'attendance');
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishNotice(e: FormEvent) {
    e.preventDefault();
    const selectedBatch = visibleBatches.find((b) => b.id === nBatchId);
    if (!isAdmin && !selectedBatch) {
      setStatusMsg('Select one of your assigned batches to post a notice.');
      return;
    }

    const targetBatchCode = selectedBatch ? selectedBatch.batchCode : 'ALL';
    const parsed = noticeInputSchema.safeParse({
      title: nTitle,
      titleBn: nTitleBn,
      body: nBody,
      bodyBn: nBodyBn,
      audience: nAudience,
      batchCode: targetBatchCode,
      expiresDate: nExpiresDate,
    });

    if (!parsed.success) {
      setStatusMsg(parsed.error.issues[0]?.message || 'Invalid notice fields.');
      return;
    }

    setBusy(true);
    setStatusMsg('');
    try {
      await addDoc(collection(db, 'notices'), {
        ...parsed.data,
        ...(selectedBatch ? { batchId: selectedBatch.id, courseId: selectedBatch.courseId } : {}),
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setNTitle('');
      setNTitleBn('');
      setNBody('');
      setNBodyBn('');
      setNExpiresDate('');
      await onRefreshPublic();
      setStatusMsg(
        selectedBatch
          ? `Notice published for batch ${selectedBatch.batchCode}.`
          : 'Academy-wide notice published.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notices');
    } finally {
      setBusy(false);
    }
  }

  const displayName = (
    profile?.displayName ||
    instructorRecord?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Instructor'
  ).trim();

  const tabs: Array<{ id: InstructorTab; label: string }> = [
    { id: 'batches', label: `My Batches (${visibleBatches.length})` },
    { id: 'attendance', label: 'Attendance' },
    { id: 'students', label: `Students (${enrollments.length})` },
    { id: 'notices', label: 'Notices' },
  ];

  return (
    <div className="space-y-8">
      {/* Personalized Instructor Banner */}
      <div className="bg-[#0b1f3a] dark:bg-[#0d1c32] border border-[#163156] dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <ProfileAvatar
            name={displayName}
            photoUrl={resolveAvatarUrl(profile, user.photoURL)}
            size="lg"
            className="ring-2 ring-[#00d4ff]/40"
          />
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00d4ff]">
              <BookOpenCheck className="w-3.5 h-3.5" />
              Instructor Portal
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
              Welcome, {displayName}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              {instructorRecord?.specialization || 'Faculty Member'} · {user.email}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-2">
              {assignedCourseTitles.map((title) => (
                <span
                  key={title}
                  className="px-2 py-0.5 text-[11px] font-medium bg-white/10 text-[#00d4ff] rounded"
                >
                  {title}
                </span>
              ))}
            </div>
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Assigned Batches</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-[#00d4ff] mt-1">
            {visibleBatches.length}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Enrolled Students</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {enrollments.length}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Sessions Logged</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {attendance.length}
          </p>
        </div>
        <div className={`${cardCls} p-5`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Notices</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
            {visibleNotices.length}
          </p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setStatusMsg('');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-slate-950 text-[#0b1f3a] dark:text-[#00d4ff] shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0b1f3a] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="px-4 py-3 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-lg text-sm text-sky-900 dark:text-sky-200 animate-fade-in">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <div className={`h-48 ${cardCls} animate-pulse`} />
      ) : tab === 'batches' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleBatches.length === 0 ? (
            <div className={`${cardCls} p-8 text-sm text-slate-500 dark:text-slate-400`}>
              No batches are currently open for your assigned course(s). Ask the admin to create a batch in Admin Workspace.
            </div>
          ) : (
            visibleBatches.map((b) => {
              const isEditing = editingBatchId === b.id;
              return (
                <div key={b.id} className={`${cardCls} p-6 space-y-4`}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-sky-700 dark:text-[#00d4ff] font-semibold">
                          {b.batchCode}
                        </span>{' '}
                        · <span className="capitalize">{b.mode}</span>
                      </p>
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
                        {b.courseTitle}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {b.scheduleText} · {b.campusRoom || 'Online Live Room'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingBatchId('') : startEditBatch(b))}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                    >
                      {isEditing ? 'Cancel' : 'Update Links'}
                    </button>
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => void handleSaveBatchLinks(e, b)}
                      className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800"
                    >
                      <input
                        value={editNextLabel}
                        onChange={(e) => setEditNextLabel(e.target.value)}
                        placeholder="Next class label (e.g. Friday · 10:00 AM)"
                        className={inputCls}
                      />
                      <input
                        value={editMeetUrl}
                        onChange={(e) => setEditMeetUrl(e.target.value)}
                        placeholder="Meet / Zoom / Teams / Jitsi URL (https://...)"
                        className={inputCls}
                      />
                      <input
                        value={editPlaylistUrl}
                        onChange={(e) => setEditPlaylistUrl(e.target.value)}
                        placeholder="YouTube / Vimeo / Drive URL (https://...)"
                        className={inputCls}
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Only trusted class links are accepted (Google Meet, Zoom, Teams, Jitsi, YouTube, Vimeo, Google Drive, Classroom).
                      </p>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
                      >
                        {busy ? 'Saving...' : 'Save Class Links'}
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Instructor: <strong>{b.instructorName}</strong> · Next class:{' '}
                        {b.nextClassLabel || 'Not set'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {b.liveMeetingUrl && (
                          <a
                            href={b.liveMeetingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]"
                          >
                            <Video className="w-3.5 h-3.5" />
                            Live Class Room
                          </a>
                        )}
                        {b.recordedPlaylistUrl && (
                          <a
                            href={b.recordedPlaylistUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Recorded Playlist
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : tab === 'attendance' ? (
        <div className="space-y-6">
          <form onSubmit={handleLogAttendance} className={`${cardCls} p-6 space-y-4`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Log Daily Hybrid Class Attendance
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={aEnrollId}
                onChange={(e) => setAEnrollId(e.target.value)}
                className={inputCls}
              >
                {enrollments.length === 0 && <option value="">No enrolled students yet</option>}
                {enrollments.map((enr) => (
                  <option key={enr.id} value={enr.id}>
                    {enr.studentName} · {enr.batchCode}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={aDate}
                onChange={(e) => setADate(e.target.value)}
                className={inputCls}
              />
              <input
                required
                value={aTopic}
                onChange={(e) => setATopic(e.target.value)}
                placeholder="Session topic (e.g. React Hooks)"
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={aMode}
                onChange={(e) => setAMode(e.target.value as 'offline' | 'online')}
                className={inputCls}
              >
                <option value="offline">Offline (Campus)</option>
                <option value="online">Online (Live)</option>
              </select>
              <select
                value={aStatus}
                onChange={(e) => setAStatus(e.target.value as AttendanceStatus)}
                className={inputCls}
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
              </select>
              <input
                value={aNote}
                onChange={(e) => setANote(e.target.value)}
                placeholder="Optional note"
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={busy || enrollments.length === 0}
              className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Record Session'}
            </button>
          </form>

          <div className={`overflow-x-auto ${cardCls}`}>
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className={theadRowCls}>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Topic</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {attendance.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500 dark:text-slate-400">
                      No attendance sessions recorded yet.
                    </td>
                  </tr>
                ) : (
                  attendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 dark:text-slate-300">
                        {rec.sessionDate}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                        {rec.studentName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-sky-700 dark:text-[#00d4ff]">
                        {rec.batchCode}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {rec.sessionTopic}
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-600 dark:text-slate-300">
                        {rec.sessionMode}
                      </td>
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
        </div>
      ) : tab === 'students' ? (
        <div className={`overflow-x-auto ${cardCls}`}>
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className={theadRowCls}>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Student Code</th>
                <th className="py-3 px-4">Course & Batch</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                    No enrolled students yet.
                  </td>
                </tr>
              ) : (
                enrollments.map((enr) => {
                  const pct =
                    enr.attendanceTotal > 0
                      ? Math.round((enr.attendancePresent / enr.attendanceTotal) * 100)
                      : 0;
                  return (
                    <tr key={enr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {enr.studentName}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-sky-700 dark:text-[#00d4ff]">
                        {enr.studentCode}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {enr.courseTitle} · <span className="font-mono text-xs">{enr.batchCode}</span>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-600 dark:text-slate-300">
                        {enr.mode}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {enr.attendancePresent}/{enr.attendanceTotal}{' '}
                        {enr.attendanceTotal > 0 ? `(${pct}%)` : ''}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handlePublishNotice} className={`lg:col-span-5 ${cardCls} p-6 space-y-4`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Post Class Notice
            </h3>
            <input
              required
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder="Notice title (English)"
              className={inputCls}
            />
            <input
              value={nTitleBn}
              onChange={(e) => setNTitleBn(e.target.value)}
              placeholder="শিরোনাম (বাংলা - ঐচ্ছিক)"
              className={inputCls}
            />
            <textarea
              required
              rows={3}
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              placeholder="Announcement details (English)"
              className={inputCls}
            />
            <textarea
              rows={2}
              value={nBodyBn}
              onChange={(e) => setNBodyBn(e.target.value)}
              placeholder="বিস্তারিত (বাংলা - ঐচ্ছিক)"
              className={inputCls}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={nAudience}
                onChange={(e) => setNAudience(e.target.value as NoticeAudience)}
                className={inputCls}
              >
                <option value="all">All</option>
                <option value="students">Students</option>
                <option value="guardians">Guardians</option>
              </select>
              <select
                value={nBatchId}
                onChange={(e) => setNBatchId(e.target.value)}
                aria-label="Target batch"
                className={`${inputCls} font-mono`}
              >
                {isAdmin && <option value="">ALL (Academy-wide)</option>}
                {!isAdmin && visibleBatches.length === 0 && (
                  <option value="">No assigned batches</option>
                )}
                {visibleBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode}
                  </option>
                ))}
              </select>
            </div>
            {!isAdmin && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Instructor notices are delivered only to students and guardians in the selected assigned batch (not the public homepage).
              </p>
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '1 Day', days: 1 },
                  { label: '7 Days', days: 7 },
                  { label: '30 Days', days: 30 },
                ].map((preset) => {
                  const target = addDaysFromToday(preset.days);
                  return (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => setNExpiresDate(target)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                        nExpiresDate === target
                          ? 'bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a] border-transparent'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setNExpiresDate('')}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                    nExpiresDate === ''
                      ? 'bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a] border-transparent'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  No Expiry
                </button>
              </div>
              <input
                type="date"
                min={getLocalTodayStr()}
                value={nExpiresDate}
                onChange={(e) => setNExpiresDate(e.target.value)}
                aria-label="Notice expiry date"
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <button
              type="submit"
              disabled={busy || (!isAdmin && visibleBatches.length === 0)}
              className="w-full py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
            >
              Publish Notice
            </button>
          </form>

          <div className={`lg:col-span-7 ${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {visibleNotices.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                No notices published yet.
              </div>
            ) : (
              visibleNotices.map((n) => (
                <div key={n.id} className="p-4 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    Audience: {n.audience} · Batch: {n.batchCode} ·{' '}
                    <span className="normal-case">{formatNoticeExpiry(n.expiresDate)}</span>
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{n.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
