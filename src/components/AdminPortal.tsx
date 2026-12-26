import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { getCoursePricing } from '../lib/course-utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatBdt } from '../lib/i18n';
import { INITIAL_BATCHES, INITIAL_COURSES, INITIAL_NOTICES } from '../lib/seed-data';
import {
  attendanceInputSchema,
  batchInputSchema,
  emailToDocId,
  generateStudentCode,
  instructorCreateSchema,
  noticeInputSchema,
  type Admission,
  type AdmissionStatus,
  type AttendanceStatus,
  type Batch,
  type Course,
  type DeliveryMode,
  type Enrollment,
  type FeeStatus,
  type GuardianLink,
  type Instructor,
  type InstructorStatus,
  type Notice,
  type NoticeAudience,
  type UserProfile,
} from '../lib/types';
import { CourseManager } from './CourseManager';
import { ProfileAvatar } from './ProfileAvatar';

type AdminTab = 'overview' | 'courses' | 'instructors' | 'users' | 'admissions' | 'batches' | 'attendance' | 'links' | 'notices';

interface AdminPortalProps {
  user: User;
  courses: Course[];
  batches: Batch[];
  notices: Notice[];
  onRefreshPublic: () => Promise<void>;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const inputCls = 'w-full px-3 py-2 text-sm bg-white dark:bg-[#07111f] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';
const theadRowCls = 'bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300';

export function AdminPortal({
  user,
  courses,
  batches,
  notices,
  onRefreshPublic,
}: AdminPortalProps) {
  const validTabs: AdminTab[] = ['overview', 'courses', 'instructors', 'users', 'admissions', 'batches', 'attendance', 'links', 'notices'];
  const [tab, setTab] = useState<AdminTab>(() => {
    try {
      const saved = sessionStorage.getItem('skyvon-admin-tab') as AdminTab | null;
      if (saved && validTabs.includes(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'overview';
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('skyvon-admin-tab', tab);
    } catch {
      // ignore storage errors
    }
  }, [tab]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [links, setLinks] = useState<GuardianLink[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const [bCourseId, setBCourseId] = useState('');
  const [bCode, setBCode] = useState('');
  const [bInstructor, setBInstructor] = useState('');
  const [bMode, setBMode] = useState<DeliveryMode>('hybrid');
  const [bSchedule, setBSchedule] = useState('');
  const [bRoom, setBRoom] = useState('');
  const [bMeetUrl, setBMeetUrl] = useState('https://meet.google.com');
  const [bRecordUrl, setBRecordUrl] = useState('');
  const [bSeatLimit, setBSeatLimit] = useState(20);

  const [aEnrollId, setAEnrollId] = useState('');
  const [aDate, setADate] = useState(() => new Date().toISOString().slice(0, 10));
  const [aTopic, setATopic] = useState('');
  const [aMode, setAMode] = useState<'offline' | 'online'>('offline');
  const [aStatus, setAStatus] = useState<AttendanceStatus>('present');
  const [aNote, setANote] = useState('');

  const [nTitle, setNTitle] = useState('');
  const [nTitleBn, setNTitleBn] = useState('');
  const [nBody, setNBody] = useState('');
  const [nBodyBn, setNBodyBn] = useState('');
  const [nAudience, setNAudience] = useState<NoticeAudience>('all');
  const [nBatchCode, setNBatchCode] = useState('ALL');

  // Create instructor by Gmail + multi-course assignment state
  const [iEmail, setIEmail] = useState('');
  const [iName, setIName] = useState('');
  const [iSpec, setISpec] = useState('');
  const [iCourseIds, setICourseIds] = useState<string[]>([]);
  const [editingInstKey, setEditingInstKey] = useState('');
  const [editInstCourseIds, setEditInstCourseIds] = useState<string[]>([]);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [admSnap, enrSnap, lnkSnap, usrSnap, insSnap] = await Promise.all([
        getDocs(query(collection(db, 'admissions'), limit(50))),
        getDocs(query(collection(db, 'enrollments'), limit(50))),
        getDocs(query(collection(db, 'guardianLinks'), limit(50))),
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'instructors'), limit(100))),
      ]);
      setAdmissions(admSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Admission, 'id'>) })));
      setEnrollments(enrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) })));
      setLinks(lnkSnap.docs.map((d) => d.data() as GuardianLink));
      setProfiles(usrSnap.docs.map((d) => d.data() as UserProfile));
      setInstructors(insSnap.docs.map((d) => d.data() as Instructor));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    if (!bCourseId && courses.length > 0) setBCourseId(courses[0].id);
  }, [courses, bCourseId]);

  useEffect(() => {
    if (!aEnrollId && enrollments.length > 0) setAEnrollId(enrollments[0].id);
  }, [enrollments, aEnrollId]);

  async function handleSeedAcademyData() {
    setBusy(true);
    setStatusMsg('');
    let currentStep = 'courses';
    try {
      const courseChecks = await Promise.all(
        INITIAL_COURSES.map(async (c) => ({ item: c, snap: await getDoc(doc(db, 'courses', c.id)) })),
      );
      const missingCourses = courseChecks.filter((x) => !x.snap.exists()).map((x) => x.item);

      if (missingCourses.length > 0) {
        const batchCourses = writeBatch(db);
        for (const c of missingCourses) {
          const { id, ...rest } = c;
          batchCourses.set(doc(db, 'courses', id), {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batchCourses.commit();
      }

      currentStep = 'batches/notices';
      const [batchChecks, noticeChecks] = await Promise.all([
        Promise.all(INITIAL_BATCHES.map(async (b) => ({ item: b, snap: await getDoc(doc(db, 'batches', b.id)) }))),
        Promise.all(INITIAL_NOTICES.map(async (n) => ({ item: n, snap: await getDoc(doc(db, 'notices', n.id)) }))),
      ]);
      const missingBatches = batchChecks.filter((x) => !x.snap.exists()).map((x) => x.item);
      const missingNotices = noticeChecks.filter((x) => !x.snap.exists()).map((x) => x.item);

      if (missingBatches.length > 0 || missingNotices.length > 0) {
        const batchMeta = writeBatch(db);
        for (const b of missingBatches) {
          const { id, ...rest } = b;
          batchMeta.set(doc(db, 'batches', id), {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const n of missingNotices) {
          const { id, ...rest } = n;
          batchMeta.set(doc(db, 'notices', id), {
            ...rest,
            authorUid: user.uid,
            createdAt: serverTimestamp(),
          });
        }
        await batchMeta.commit();
      }

      await onRefreshPublic();
      if (missingCourses.length === 0 && missingBatches.length === 0 && missingNotices.length === 0) {
        setStatusMsg('All SkyVon courses, batches, and notices are already initialized.');
      } else {
        setStatusMsg(
          `Initialized ${missingCourses.length} course(s), ${missingBatches.length} hybrid batch(es), and ${missingNotices.length} notice(s).`,
        );
      }
    } catch (err) {
      setStatusMsg('Unable to initialize demo data. Please check your admin permissions and try again.');
      handleFirestoreError(err, OperationType.WRITE, `seed-academy/${currentStep}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateAdmissionStatus(adm: Admission, nextStatus: AdmissionStatus) {
    setBusy(true);
    setStatusMsg('');
    try {
      await updateDoc(doc(db, 'admissions', adm.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await loadAdminData();
      setStatusMsg(`Updated admission for ${adm.applicantName} to ${nextStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissions/${adm.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleEnrollAdmission(adm: Admission) {
    const course = courses.find((c) => c.id === adm.courseId);
    const chosenBatch = batches.find((b) => b.id === adm.batchId) || batches.find((b) => b.courseId === adm.courseId);

    if (!course || !chosenBatch) {
      setStatusMsg('Create a batch for this course before enrolling the student.');
      return;
    }

    setBusy(true);
    setStatusMsg('');
    try {
      await addDoc(collection(db, 'enrollments'), {
        studentUid: adm.applicantUid,
        studentName: adm.applicantName,
        studentCode: generateStudentCode(adm.applicantUid),
        guardianUid: '',
        courseId: course.id,
        courseTitle: course.title,
        batchId: chosenBatch.id,
        batchCode: chosenBatch.batchCode,
        mode: adm.preferredMode,
        feeTotal: getCoursePricing(course).effectiveFee,
        feePaid: 0,
        feeStatus: 'due',
        attendancePresent: 0,
        attendanceTotal: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'admissions', adm.id), {
        status: 'admitted',
        updatedAt: serverTimestamp(),
      });

      await loadAdminData();
      setStatusMsg(`${adm.applicantName} enrolled in ${chosenBatch.batchCode}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'enrollments');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateBatch(e: FormEvent) {
    e.preventDefault();
    const course = courses.find((c) => c.id === bCourseId);
    if (!course) return;

    const parsed = batchInputSchema.safeParse({
      courseId: course.id,
      courseTitle: course.title,
      batchCode: bCode.trim().toUpperCase(),
      instructorName: bInstructor,
      mode: bMode,
      scheduleText: bSchedule,
      campusRoom: bRoom,
      liveMeetingUrl: bMeetUrl,
      recordedPlaylistUrl: bRecordUrl,
      nextClassLabel: bSchedule.slice(0, 40),
      seatLimit: Number(bSeatLimit),
      enrolledCount: 0,
      status: 'open',
    });

    if (!parsed.success) {
      setStatusMsg(parsed.error.issues[0]?.message || 'Check batch form inputs.');
      return;
    }

    setBusy(true);
    try {
      const id = `batch-${parsed.data.batchCode.toLowerCase()}`;
      const existingBatch = await getDoc(doc(db, 'batches', id));
      if (existingBatch.exists()) {
        setStatusMsg(`Batch ${parsed.data.batchCode} already exists. Choose a different batch code.`);
        return;
      }
      await setDoc(doc(db, 'batches', id), {
        ...parsed.data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBCode('');
      setBInstructor('');
      setBSchedule('');
      setBRoom('');
      await onRefreshPublic();
      setStatusMsg(`Batch ${parsed.data.batchCode} created.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'batches');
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
    try {
      await addDoc(collection(db, 'attendance'), {
        ...parsed.data,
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
      await loadAdminData();
      setStatusMsg(`Logged ${aStatus} (${aMode}) for ${enr.studentName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'attendance');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateFee(enr: Enrollment, nextFeePaid: number) {
    const clamped = Math.max(0, Math.min(enr.feeTotal, nextFeePaid));
    const feeStatus: FeeStatus = clamped >= enr.feeTotal ? 'paid' : clamped > 0 ? 'partial' : 'due';
    setBusy(true);
    try {
      await updateDoc(doc(db, 'enrollments', enr.id), {
        feePaid: clamped,
        feeStatus,
        updatedAt: serverTimestamp(),
      });
      await loadAdminData();
      setStatusMsg(`Updated fee status for ${enr.studentName} to ${feeStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enrollments/${enr.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleApproveAndSyncGuardian(link: GuardianLink) {
    if (!link.guardianUid) {
      setStatusMsg('No guardian has claimed this link code yet.');
      return;
    }

    setBusy(true);
    try {
      await updateDoc(doc(db, 'guardianLinks', link.linkCode), {
        status: 'approved',
        updatedAt: serverTimestamp(),
      });

      const enrSnap = await getDocs(
        query(collection(db, 'enrollments'), where('studentUid', '==', link.studentUid), limit(25))
      );
      const attSnap = await getDocs(
        query(collection(db, 'attendance'), where('studentUid', '==', link.studentUid), limit(50))
      );

      const syncBatch = writeBatch(db);
      enrSnap.docs.forEach((d) => {
        syncBatch.update(d.ref, { guardianUid: link.guardianUid, updatedAt: serverTimestamp() });
      });
      attSnap.docs.forEach((d) => {
        syncBatch.update(d.ref, { guardianUid: link.guardianUid });
      });
      await syncBatch.commit();

      await loadAdminData();
      setStatusMsg(`Approved & synced ${link.guardianName || 'Guardian'} with ${link.studentName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `guardianLinks/${link.linkCode}`);
    } finally {
      setBusy(false);
    }
  }

  async function handlePublishNotice(e: FormEvent) {
    e.preventDefault();
    const parsed = noticeInputSchema.safeParse({
      title: nTitle,
      titleBn: nTitleBn,
      body: nBody,
      bodyBn: nBodyBn,
      audience: nAudience,
      batchCode: nBatchCode || 'ALL',
    });

    if (!parsed.success) {
      setStatusMsg(parsed.error.issues[0]?.message || 'Check notice inputs.');
      return;
    }

    setBusy(true);
    try {
      await addDoc(collection(db, 'notices'), {
        ...parsed.data,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      setNTitle('');
      setNTitleBn('');
      setNBody('');
      setNBodyBn('');
      await onRefreshPublic();
      setStatusMsg('Notice published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'notices');
    } finally {
      setBusy(false);
    }
  }

  function toggleCourseSelection(list: string[], courseId: string): string[] {
    return list.includes(courseId) ? list.filter((id) => id !== courseId) : [...list, courseId];
  }

  async function handleCreateInstructor(e: FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    const parsed = instructorCreateSchema.safeParse({
      email: iEmail,
      displayName: iName,
      specialization: iSpec,
      assignedCourseIds: iCourseIds,
    });
    if (!parsed.success) {
      setStatusMsg(parsed.error.issues[0]?.message || 'Check instructor details and select at least one course.');
      return;
    }

    const key = emailToDocId(parsed.data.email);
    setBusy(true);
    try {
      const ref = doc(db, 'instructors', key);
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, {
          displayName: parsed.data.displayName,
          specialization: parsed.data.specialization,
          assignedCourseIds: parsed.data.assignedCourseIds,
          status: 'approved',
          updatedAt: serverTimestamp(),
        });
        setStatusMsg(`Updated instructor access for ${parsed.data.email} (${parsed.data.assignedCourseIds.length} course(s)).`);
      } else {
        await setDoc(ref, {
          emailKey: key,
          email: parsed.data.email,
          displayName: parsed.data.displayName,
          specialization: parsed.data.specialization,
          assignedCourseIds: parsed.data.assignedCourseIds,
          status: 'approved',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStatusMsg(`Created instructor ID for ${parsed.data.email} with ${parsed.data.assignedCourseIds.length} assigned course(s).`);
      }
      setIEmail('');
      setIName('');
      setISpec('');
      setICourseIds([]);
      await loadAdminData();
    } catch (err) {
      setStatusMsg('Could not create instructor. Please check the email and selected courses.');
      handleFirestoreError(err, OperationType.WRITE, `instructors/${key}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveInstructorCourses(inst: Instructor) {
    if (editInstCourseIds.length === 0) {
      setStatusMsg('Select at least one course for the instructor.');
      return;
    }
    setBusy(true);
    setStatusMsg('');
    try {
      await updateDoc(doc(db, 'instructors', inst.emailKey), {
        assignedCourseIds: editInstCourseIds,
        updatedAt: serverTimestamp(),
      });
      setEditingInstKey('');
      await loadAdminData();
      setStatusMsg(`Updated assigned courses for ${inst.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `instructors/${inst.emailKey}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSetInstructorStatus(inst: Instructor, nextStatus: InstructorStatus) {
    setBusy(true);
    setStatusMsg('');
    try {
      await updateDoc(doc(db, 'instructors', inst.emailKey), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      await loadAdminData();
      setStatusMsg(`${inst.displayName} is now ${nextStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `instructors/${inst.emailKey}`);
    } finally {
      setBusy(false);
    }
  }

  function handlePrefillInstructorFromProfile(profile: UserProfile) {
    setIEmail(profile.email);
    setIName(profile.displayName || profile.email.split('@')[0]);
    setISpec('');
    setICourseIds([]);
    setTab('instructors');
    setStatusMsg(`Select one or more courses for ${profile.email} and click Create Instructor.`);
  }

  async function handleRemoveInstructor(inst: Instructor) {
    setBusy(true);
    setStatusMsg('');
    try {
      await deleteDoc(doc(db, 'instructors', inst.emailKey));
      await loadAdminData();
      setStatusMsg(`Removed instructor access for ${inst.displayName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `instructors/${inst.emailKey}`);
    } finally {
      setBusy(false);
    }
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'courses', label: `Courses (${courses.length})` },
    { id: 'admissions', label: `Admissions (${admissions.length})` },
    { id: 'batches', label: 'Batches' },
    { id: 'attendance', label: 'Enrollments & Attendance' },
    { id: 'links', label: 'Guardian Links' },
    { id: 'instructors', label: `Instructors (${instructors.length})` },
    { id: 'users', label: `Profiles (${profiles.length})` },
    { id: 'notices', label: 'Notices' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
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

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleSeedAcademyData()}
          className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          Initialize SkyVon Demo Data
        </button>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 rounded-lg text-sm text-sky-900 dark:text-sky-200 animate-fade-in">
          {statusMsg}
        </div>
      )}

      {loading ? (
        <div className={`h-48 ${cardCls} animate-pulse`} />
      ) : tab === 'courses' ? (
        <CourseManager
          courses={courses}
          onRefreshPublic={onRefreshPublic}
          onStatusMsg={setStatusMsg}
        />
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`${cardCls} p-5`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">Published Courses</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{courses.length}</p>
            </div>
            <div className={`${cardCls} p-5`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Batches</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-[#00d4ff] mt-1">{batches.length}</p>
            </div>
            <div className={`${cardCls} p-5`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pending Admissions</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {admissions.filter((a) => a.status === 'new').length}
              </p>
            </div>
            <div className={`${cardCls} p-5`}>
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Enrollments</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">{enrollments.length}</p>
            </div>
          </div>

          <div className={`${cardCls} p-6 space-y-2`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Phase 1 Admin Checklist</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              1. Click <strong className="text-slate-900 dark:text-white">Initialize SkyVon Demo Data</strong> above if courses are empty.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              2. Review online submissions in <strong className="text-slate-900 dark:text-white">Admissions</strong> and click <strong className="text-slate-900 dark:text-white">Enroll</strong> to place students in hybrid batches.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              3. Log daily offline/online attendance in <strong className="text-slate-900 dark:text-white">Enrollments & Attendance</strong>, and approve parent accounts in <strong className="text-slate-900 dark:text-white">Guardian Links</strong>.
            </p>
          </div>
        </div>
      ) : tab === 'admissions' ? (
        <div className={`overflow-x-auto ${cardCls}`}>
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className={theadRowCls}>
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Course & Mode</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {admissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">No admissions submitted yet.</td>
                </tr>
              ) : (
                admissions.map((adm) => (
                  <tr key={adm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900 dark:text-white">{adm.applicantName}</p>
                      {adm.guardianName && <p className="text-xs text-slate-500 dark:text-slate-400">Guardian: {adm.guardianName}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-mono">{adm.phone}</p>
                      <p>{adm.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {adm.courseTitle} · <span className="capitalize text-xs text-slate-500 dark:text-slate-400">{adm.preferredMode}</span>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-xs font-medium text-sky-700 dark:text-[#00d4ff]">{adm.status}</td>
                    <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                      {adm.status === 'new' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateAdmissionStatus(adm, 'contacted')}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          Mark Called
                        </button>
                      )}
                      {adm.status !== 'admitted' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleEnrollAdmission(adm)}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-emerald-600 rounded hover:bg-emerald-700"
                        >
                          Enroll
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'batches' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateBatch} className={`lg:col-span-5 ${cardCls} p-6 space-y-4`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Create Hybrid Batch</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Course</label>
              <select value={bCourseId} onChange={(e) => setBCourseId(e.target.value)} className={inputCls}>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Batch Code</label>
                <input required value={bCode} onChange={(e) => setBCode(e.target.value)} placeholder="WEB-H05" className={`${inputCls} font-mono uppercase`} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Mode</label>
                <select value={bMode} onChange={(e) => setBMode(e.target.value as DeliveryMode)} className={inputCls}>
                  <option value="hybrid">Hybrid</option>
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Instructor</label>
                <input required value={bInstructor} onChange={(e) => setBInstructor(e.target.value)} placeholder="Instructor name" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Seat Limit</label>
                <input type="number" min={1} max={500} value={bSeatLimit} onChange={(e) => setBSeatLimit(Number(e.target.value))} className={`${inputCls} font-mono`} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Schedule</label>
              <input required value={bSchedule} onChange={(e) => setBSchedule(e.target.value)} placeholder="Fri & Sat · 4:00 PM – 5:30 PM" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Campus Room</label>
              <input value={bRoom} onChange={(e) => setBRoom(e.target.value)} placeholder="Lab 2, Campus A" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Live Meeting URL (https://)</label>
              <input value={bMeetUrl} onChange={(e) => setBMeetUrl(e.target.value)} placeholder="https://meet.google.com/..." className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Recorded Playlist URL (optional)</label>
              <input value={bRecordUrl} onChange={(e) => setBRecordUrl(e.target.value)} placeholder="https://youtube.com/..." className={inputCls} />
            </div>
            <button
              type="submit"
              disabled={busy || courses.length === 0}
              className="w-full py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
            >
              Create Batch
            </button>
          </form>

          <div className={`lg:col-span-7 ${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {batches.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No batches yet.</div>
            ) : (
              batches.map((b) => (
                <div key={b.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      <span className="font-mono text-sky-700 dark:text-[#00d4ff]">{b.batchCode}</span> · {b.courseTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {b.mode} · {b.scheduleText} · {b.campusRoom || 'Online'}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {b.enrolledCount}/{b.seatLimit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      ) : tab === 'attendance' ? (
        <div className="space-y-6">
          <form onSubmit={handleLogAttendance} className={`${cardCls} p-6 space-y-4`}>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Log Hybrid Class Attendance</h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <select value={aEnrollId} onChange={(e) => setAEnrollId(e.target.value)} className={inputCls}>
                {enrollments.length === 0 && <option value="">No enrollments</option>}
                {enrollments.map((enr) => (
                  <option key={enr.id} value={enr.id}>
                    {enr.studentName} ({enr.batchCode})
                  </option>
                ))}
              </select>
              <input type="date" value={aDate} onChange={(e) => setADate(e.target.value)} className={`${inputCls} font-mono`} />
              <input required value={aTopic} onChange={(e) => setATopic(e.target.value)} placeholder="Class topic" className={inputCls} />
              <select value={aMode} onChange={(e) => setAMode(e.target.value as 'offline' | 'online')} className={inputCls}>
                <option value="offline">Offline Lab</option>
                <option value="online">Live Online</option>
              </select>
              <select value={aStatus} onChange={(e) => setAStatus(e.target.value as AttendanceStatus)} className={inputCls}>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="absent">Absent</option>
              </select>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input value={aNote} onChange={(e) => setANote(e.target.value)} placeholder="Optional note for student/guardian" className={`flex-1 ${inputCls}`} />
              <button
                type="submit"
                disabled={busy || enrollments.length === 0}
                className="px-5 py-2 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
              >
                Record Session
              </button>
            </div>
          </form>

          <div className={`overflow-x-auto ${cardCls}`}>
            <table className="w-full text-left border-collapse min-w-[740px]">
              <thead>
                <tr className={theadRowCls}>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">Fee Paid / Total</th>
                  <th className="py-3 px-4 text-right">Quick Fee Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {enrollments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">No enrollments yet.</td>
                  </tr>
                ) : (
                  enrollments.map((enr) => (
                    <tr key={enr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{enr.studentName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 dark:text-[#00d4ff]">{enr.batchCode}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {enr.attendancePresent}/{enr.attendanceTotal}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatBdt(enr.feePaid)} / {formatBdt(enr.feeTotal)} ({enr.feeStatus})
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateFee(enr, enr.feePaid + 2000)}
                          className="px-2.5 py-1 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          +৳2,000
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateFee(enr, enr.feeTotal)}
                          className="px-2.5 py-1 text-xs font-medium bg-emerald-600 text-white rounded hover:bg-emerald-700"
                        >
                          Mark Paid
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'links' ? (
        <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
          {links.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No guardian link codes generated yet.</div>
          ) : (
            links.map((lnk) => (
              <div key={lnk.linkCode} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lnk.studentName} · <span className="font-mono text-xs text-sky-700 dark:text-[#00d4ff]">{lnk.linkCode}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Guardian: {lnk.guardianName || 'Not claimed yet'} · Status:{' '}
                    <span className="capitalize font-medium">{lnk.status}</span>
                  </p>
                </div>
                {lnk.guardianUid && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleApproveAndSyncGuardian(lnk)}
                    className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] whitespace-nowrap shrink-0"
                  >
                    Approve & Sync Enrollments
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : tab === 'instructors' ? (
        <div className="space-y-6">
          {/* Admin Create Instructor by Gmail + Multi-Course Assignment */}
          <form onSubmit={handleCreateInstructor} className={`${cardCls} p-6 space-y-4`}>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Create Instructor ID by Gmail
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Only Gmail accounts added here can access the Instructor Portal when they sign in. You can assign one or multiple courses at once.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Instructor Gmail</span>
                <input
                  type="email"
                  required
                  value={iEmail}
                  onChange={(e) => setIEmail(e.target.value)}
                  placeholder="teacher@gmail.com"
                  className={inputCls}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Full Name</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={iName}
                  onChange={(e) => setIName(e.target.value)}
                  placeholder="Instructor full name"
                  className={inputCls}
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Specialization (optional)</span>
                <input
                  type="text"
                  maxLength={120}
                  value={iSpec}
                  onChange={(e) => setISpec(e.target.value)}
                  placeholder="e.g. Web Development, Robotics"
                  className={inputCls}
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Assign Courses ({iCourseIds.length} selected)
                </span>
                {courses.length > 0 && (
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => setICourseIds(courses.map((c) => c.id))}
                      className="text-sky-700 dark:text-[#00d4ff] font-medium hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setICourseIds([])}
                      className="text-slate-500 dark:text-slate-400 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {courses.length === 0 ? (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  No courses found yet. Click <strong>Initialize SkyVon Demo Data</strong> above first.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {courses.map((c) => {
                    const checked = iCourseIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-sky-50 dark:bg-[#00d4ff]/10 border-sky-400 dark:border-[#00d4ff]'
                            : 'bg-slate-50 dark:bg-[#07111f] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setICourseIds((prev) => toggleCourseSelection(prev, c.id))}
                          className="mt-0.5 accent-[#0b1f3a] dark:accent-[#00d4ff]"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                            {c.title}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                            {c.category} · {c.mode}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || courses.length === 0}
              className="px-5 py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Create Instructor'}
            </button>
          </form>

          {/* Existing Instructors Directory */}
          <div className={`${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {instructors.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                No instructors added yet. Use the form above to add a Gmail and assign courses.
              </div>
            ) : (
              instructors.map((inst) => {
                const isEditingCourses = editingInstKey === inst.emailKey;
                const assignedList = Array.isArray(inst.assignedCourseIds) ? inst.assignedCourseIds : [];
                return (
                  <div key={inst.emailKey} className="p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <ProfileAvatar
                          name={inst.displayName || inst.email}
                          photoUrl={profiles.find((pr) => emailToDocId(pr.email) === inst.emailKey)?.photoDataUrl || undefined}
                          size="md"
                        />
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {inst.displayName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {inst.email} · {inst.specialization || 'Faculty'}
                          </p>
                          <p
                            className={`text-xs font-medium capitalize ${
                              inst.status === 'approved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            Status: {inst.status}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {assignedList.map((cid) => {
                              const courseTitle = courses.find((c) => c.id === cid)?.title || cid;
                              return (
                                <span
                                  key={cid}
                                  className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded"
                                >
                                  {courseTitle}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingCourses) {
                              setEditingInstKey('');
                            } else {
                              setEditingInstKey(inst.emailKey);
                              setEditInstCourseIds(assignedList);
                            }
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          {isEditingCourses ? 'Cancel' : 'Edit Courses'}
                        </button>
                        {inst.status === 'approved' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSetInstructorStatus(inst, 'suspended')}
                            className="px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 rounded-lg hover:bg-amber-100 disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSetInstructorStatus(inst, 'approved')}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRemoveInstructor(inst)}
                          className="px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 rounded-lg hover:bg-rose-100 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {isEditingCourses && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {courses.map((c) => {
                            const checked = editInstCourseIds.includes(c.id);
                            return (
                              <label
                                key={c.id}
                                className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer text-xs font-medium ${
                                  checked
                                    ? 'bg-sky-50 dark:bg-[#00d4ff]/10 border-sky-400 dark:border-[#00d4ff] text-slate-900 dark:text-white'
                                    : 'bg-slate-50 dark:bg-[#07111f] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setEditInstCourseIds((prev) => toggleCourseSelection(prev, c.id))
                                  }
                                  className="accent-[#0b1f3a] dark:accent-[#00d4ff]"
                                />
                                <span className="truncate">{c.title}</span>
                              </label>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSaveInstructorCourses(inst)}
                          className="px-4 py-2 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
                        >
                          Save Assigned Courses
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : tab === 'users' ? (
        <div className={`overflow-x-auto ${cardCls}`}>
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className={theadRowCls}>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Student Code</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-right">Instructor Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {profiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-4 text-center text-slate-500 dark:text-slate-400">
                    No registered member profiles yet.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => {
                  const key = emailToDocId(p.email);
                  const instRecord = instructors.find((i) => i.emailKey === key);
                  return (
                    <tr key={p.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <ProfileAvatar
                            name={p.displayName || p.email}
                            photoUrl={p.photoDataUrl || undefined}
                            size="sm"
                          />
                          <span className="font-semibold text-slate-900 dark:text-white">{p.displayName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{p.email}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{p.phone || '—'}</td>
                      <td className="py-3 px-4 font-mono text-xs text-sky-700 dark:text-[#00d4ff]">{p.studentCode || '—'}</td>
                      <td className="py-3 px-4 font-medium capitalize text-slate-700 dark:text-slate-200">{p.role}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {instRecord?.status === 'approved' ? (
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Instructor ({instRecord.assignedCourseIds?.length || 0} course)
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handlePrefillInstructorFromProfile(p)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
                          >
                            Assign Courses
                          </button>
                        )}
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
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Publish Notice</h3>
            <input required value={nTitle} onChange={(e) => setNTitle(e.target.value)} placeholder="Notice title (English)" className={inputCls} />
            <input value={nTitleBn} onChange={(e) => setNTitleBn(e.target.value)} placeholder="শিরোনাম (বাংলা - ঐচ্ছিক)" className={inputCls} />
            <textarea required rows={3} value={nBody} onChange={(e) => setNBody(e.target.value)} placeholder="Announcement body (English)" className={inputCls} />
            <textarea rows={2} value={nBodyBn} onChange={(e) => setNBodyBn(e.target.value)} placeholder="বিস্তারিত (বাংলা - ঐচ্ছিক)" className={inputCls} />
            <div className="grid grid-cols-2 gap-3">
              <select value={nAudience} onChange={(e) => setNAudience(e.target.value as NoticeAudience)} className={inputCls}>
                <option value="all">All</option>
                <option value="students">Students</option>
                <option value="guardians">Guardians</option>
              </select>
              <input value={nBatchCode} onChange={(e) => setNBatchCode(e.target.value)} placeholder="Batch code or ALL" className={`${inputCls} font-mono`} />
            </div>
            <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff]">
              Publish Notice
            </button>
          </form>

          <div className={`lg:col-span-7 ${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
            {notices.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">No notices published yet.</div>
            ) : (
              notices.map((n) => (
                <div key={n.id} className="p-4 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                    Audience: {n.audience} · Batch: {n.batchCode}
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
