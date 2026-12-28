import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SkyVonChatbot } from './chatbot/SkyVonChatbot';
import { AboutPage } from './components/AboutPage';
import { AcademyLoader } from './components/AcademyLoader';
import { ContactPage } from './components/ContactPage';
import { CoursesPage } from './components/CoursesPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalShell, type PortalTab } from './components/PortalShell';
import { ProjectsPage } from './components/ProjectsPage';
import { PublicFooter } from './components/PublicFooter';
import { PublicHeader, type PublicPage } from './components/PublicHeader';
import { PublicHome } from './components/PublicHome';
import { TeamPage } from './components/TeamPage';
import type { Theme } from './components/ThemeToggle';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { filterActiveNotices } from './lib/notice-utils';
import {
  emailToDocId,
  generateStudentCode,
  type Batch,
  type Course,
  type Instructor,
  type Language,
  type Notice,
  type UserProfile,
} from './lib/types';

const VALID_PUBLIC_PAGES: PublicPage[] = ['home', 'courses', 'about', 'team', 'projects', 'contact'];
const VALID_PORTAL_TABS: PortalTab[] = ['student', 'guardian', 'instructor', 'admin', 'profile'];

interface ParsedRoute {
  view: 'public' | 'portal';
  publicPage: PublicPage;
  portalTab: PortalTab;
}

function parseRouteFromHash(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase().trim();
  if (clean.startsWith('portal')) {
    const maybeTab = clean.split('/')[1] as PortalTab | undefined;
    const portalTab: PortalTab =
      maybeTab && VALID_PORTAL_TABS.includes(maybeTab) ? maybeTab : 'student';
    return { view: 'portal', publicPage: 'home', portalTab };
  }
  if (clean && VALID_PUBLIC_PAGES.includes(clean as PublicPage)) {
    return { view: 'public', publicPage: clean as PublicPage, portalTab: 'student' };
  }
  return { view: 'public', publicPage: 'home', portalTab: 'student' };
}

function buildHash(view: 'public' | 'portal', publicPage: PublicPage, portalTab: PortalTab): string {
  if (view === 'portal') return `#/portal/${portalTab}`;
  return `#/${publicPage}`;
}

function SkyVonApp() {
  const initialRoute = useRef<ParsedRoute>(parseRouteFromHash(window.location.hash)).current;

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [instructorRecord, setInstructorRecord] = useState<Instructor | null>(null);
  const isInstructor = Boolean(instructorRecord && instructorRecord.status === 'approved');

  const [view, setView] = useState<'public' | 'portal'>(initialRoute.view);
  const [publicPage, setPublicPage] = useState<PublicPage>(initialRoute.publicPage);
  const [portalTab, setPortalTab] = useState<PortalTab>(initialRoute.portalTab);
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('skyvon-lang');
      if (saved === 'bn' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('skyvon-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem('skyvon-lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Keep URL hash synced with current page/portal tab so browser refresh & Back/Forward stay on the same page
  useEffect(() => {
    if (!authReady) return;
    const nextHash = buildHash(view, publicPage, portalTab);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, [authReady, view, publicPage, portalTab]);

  useEffect(() => {
    function handleHashChange() {
      const parsed = parseRouteFromHash(window.location.hash);
      if (parsed.view === 'portal') {
        if (!user) {
          setView('public');
          setPublicPage('home');
          return;
        }
        if (parsed.portalTab === 'admin' && !isAdmin) {
          setPortalTab(isInstructor ? 'instructor' : profile?.role === 'guardian' ? 'guardian' : 'student');
        } else if (parsed.portalTab === 'instructor' && !isInstructor && !isAdmin) {
          setPortalTab(profile?.role === 'guardian' ? 'guardian' : 'student');
        } else {
          setPortalTab(parsed.portalTab);
        }
        setView('portal');
      } else {
        setView('public');
        setPublicPage(parsed.publicPage);
      }
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [user, isAdmin, isInstructor, profile]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('skyvon-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const signInInFlightRef = useRef(false);

  const loadPublicCatalog = useCallback(async () => {
    setPublicLoading(true);
    try {
      const [cSnap, bSnap, nSnap] = await Promise.all([
        getDocs(query(collection(db, 'courses'), limit(24))),
        getDocs(query(collection(db, 'batches'), limit(30))),
        getDocs(query(collection(db, 'notices'), limit(15))),
      ]);
      setCourses(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) })));
      setBatches(bSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Batch, 'id'>) })));
      setNotices(nSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Notice, 'id'>) })));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'public-catalog');
    } finally {
      setPublicLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setInstructorRecord(null);
        setView('public');
        setAuthReady(true);
        return;
      }

      const bootstrapped =
        firebaseUser.emailVerified && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

      let adminFlag = bootstrapped;
      if (!adminFlag && firebaseUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
          adminFlag = adminDoc.exists();
        } catch {
          adminFlag = false;
        }
      }
      setIsAdmin(adminFlag);

      let instData: Instructor | null = null;
      if (firebaseUser.emailVerified && firebaseUser.email) {
        try {
          const instSnap = await getDoc(doc(db, 'instructors', emailToDocId(firebaseUser.email)));
          instData = instSnap.exists() ? (instSnap.data() as Instructor) : null;
          setInstructorRecord(instData);
        } catch {
          setInstructorRecord(null);
        }
      } else {
        setInstructorRecord(null);
      }

      let resolvedRole: UserProfile['role'] = 'student';
      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const loaded = snap.data() as UserProfile;
          setProfile(loaded);
          resolvedRole = loaded.role;
        } else if (firebaseUser.email && firebaseUser.emailVerified) {
          const newProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName || firebaseUser.email.split('@')[0]).slice(0, 100),
            email: firebaseUser.email,
            phone: '',
            role: 'student' as const,
            studentCode: generateStudentCode(firebaseUser.uid),
            linkedStudentUid: '',
            linkedStudentName: '',
            preferredLang: 'en' as const,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          const created = await getDoc(userRef);
          if (created.exists()) {
            const loaded = created.data() as UserProfile;
            setProfile(loaded);
            resolvedRole = loaded.role;
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      } finally {
        // Respect requested portal tab from URL hash if user is authorized for it
        const requested = parseRouteFromHash(window.location.hash);
        if (requested.view === 'portal') {
          const instructorApproved = instData?.status === 'approved';
          if (requested.portalTab === 'admin' && !adminFlag) {
            setPortalTab(instructorApproved ? 'instructor' : resolvedRole === 'guardian' ? 'guardian' : 'student');
          } else if (requested.portalTab === 'instructor' && !instructorApproved && !adminFlag) {
            setPortalTab(resolvedRole === 'guardian' ? 'guardian' : 'student');
          } else {
            setPortalTab(requested.portalTab);
          }
          setView('portal');
        }
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  async function handleSignIn() {
    if (signInInFlightRef.current) return;
    signInInFlightRef.current = true;
    setSigningIn(true);
    setAuthMessage('');
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user.emailVerified && cred.user.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setPortalTab('admin');
      } else {
        try {
          const instPromise =
            cred.user.emailVerified && cred.user.email
              ? getDoc(doc(db, 'instructors', emailToDocId(cred.user.email)))
              : Promise.resolve(null);
          const [instSnap, userSnap] = await Promise.all([
            instPromise,
            getDoc(doc(db, 'users', cred.user.uid)),
          ]);
          const instData = instSnap && instSnap.exists() ? (instSnap.data() as Instructor) : null;
          setInstructorRecord(instData);
          if (instData?.status === 'approved') {
            setPortalTab('instructor');
          } else {
            const savedRole = userSnap.exists() ? (userSnap.data() as UserProfile).role : 'student';
            setPortalTab(savedRole === 'guardian' ? 'guardian' : 'student');
          }
        } catch {
          setPortalTab('student');
        }
      }
      setView('portal');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthMessage('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthMessage('This domain is not authorized in Firebase Authentication settings yet.');
      } else {
        setAuthMessage('Unable to complete Google sign-in. Please try again.');
        console.error('Sign in failed:', err);
      }
    } finally {
      signInInFlightRef.current = false;
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setView('public');
  }

  function handleNavigatePage(page: PublicPage) {
    setView('public');
    setPublicPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleApplyCourse(courseId: string, batchId?: string) {
    setSelectedCourseId(courseId);
    setSelectedBatchId(batchId || '');
    handleNavigatePage('contact');
  }

  function handleOpenPortal(tab?: PortalTab) {
    if (tab === 'admin' && !isAdmin) {
      setPortalTab(isInstructor ? 'instructor' : profile?.role === 'guardian' ? 'guardian' : 'student');
    } else if (tab === 'instructor' && !isInstructor && !isAdmin) {
      setPortalTab(profile?.role === 'guardian' ? 'guardian' : 'student');
    } else if (tab) {
      setPortalTab(tab);
    } else {
      setPortalTab(
        isAdmin
          ? 'admin'
          : isInstructor
            ? 'instructor'
            : profile?.role === 'guardian'
              ? 'guardian'
              : 'student',
      );
    }
    setView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (!authReady) {
    return <AcademyLoader />;
  }

  if (view === 'portal' && user) {
    return (
      <PortalShell
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        isInstructor={isInstructor}
        instructorRecord={instructorRecord}
        activeTab={portalTab}
        courses={courses}
        batches={batches}
        notices={notices}
        onTabChange={setPortalTab}
        onProfileUpdated={setProfile}
        onBackHome={() => handleNavigatePage('home')}
        onSignOut={() => void handleSignOut()}
        onRefreshPublic={loadPublicCatalog}
        theme={theme}
        onThemeChange={setTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f9fc] dark:bg-[#07111f] text-[#13233a] dark:text-slate-100 flex flex-col transition-colors duration-200">
      <PublicHeader
        lang={lang}
        activePage={publicPage}
        isSignedIn={Boolean(user)}
        userName={profile?.displayName || user?.displayName || ''}
        signingIn={signingIn}
        onNavigatePage={handleNavigatePage}
        onOpenPortal={() => handleOpenPortal()}
        onSignIn={() => void handleSignIn()}
      />

      {authMessage && (
        <div role="alert" className="max-w-7xl mx-auto px-6 pt-4 w-full animate-fade-in">
          <div className="bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-sm text-amber-900 dark:text-amber-200">
            <span>{authMessage}</span>
            <button
              type="button"
              onClick={() => setAuthMessage('')}
              className="text-xs font-medium text-amber-800 dark:text-amber-300 hover:underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 animate-fade-in" key={publicPage}>
        {publicPage === 'courses' ? (
          <CoursesPage
            courses={courses.filter((c) => c.isPublished !== false)}
            batches={batches}
            loading={publicLoading}
            lang={lang}
            theme={theme}
            onThemeChange={setTheme}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
            onOpenPortal={() => handleOpenPortal(isAdmin ? 'admin' : 'student')}
            onApplyCourse={handleApplyCourse}
          />
        ) : publicPage === 'about' ? (
          <AboutPage lang={lang} theme={theme} onThemeChange={setTheme} onNavigatePage={handleNavigatePage} />
        ) : publicPage === 'team' ? (
          <TeamPage lang={lang} theme={theme} onThemeChange={setTheme} onNavigatePage={handleNavigatePage} />
        ) : publicPage === 'projects' ? (
          <ProjectsPage lang={lang} theme={theme} onThemeChange={setTheme} onNavigatePage={handleNavigatePage} />
        ) : publicPage === 'contact' ? (
          <ContactPage
            courses={courses.filter((c) => c.isPublished !== false)}
            batches={batches}
            lang={lang}
            theme={theme}
            onThemeChange={setTheme}
            user={user}
            selectedCourseId={selectedCourseId}
            selectedBatchId={selectedBatchId}
            onSignIn={() => void handleSignIn()}
            onOpenPortal={() => handleOpenPortal('student')}
          />
        ) : (
          <PublicHome
            courses={courses.filter((c) => c.isPublished !== false)}
            batches={batches}
            notices={filterActiveNotices(notices)}
            loading={publicLoading}
            lang={lang}
            theme={theme}
            onThemeChange={setTheme}
            user={user}
            isAdmin={isAdmin}
            onLangChange={setLang}
            onSignIn={() => void handleSignIn()}
            onOpenPortal={handleOpenPortal}
            onNavigatePage={handleNavigatePage}
            onApplyCourse={handleApplyCourse}
          />
        )}
      </div>

      <PublicFooter
        lang={lang}
        theme={theme}
        onThemeChange={setTheme}
        onNavigatePage={handleNavigatePage}
        onLangChange={setLang}
      />

      <SkyVonChatbot
        courses={courses.filter((c) => c.isPublished !== false)}
        batches={batches}
        notices={filterActiveNotices(notices)}
        lang={lang}
        onApplyCourse={() => handleNavigatePage('contact')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SkyVonApp />
    </ErrorBoundary>
  );
}
