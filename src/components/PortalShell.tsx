import { ArrowLeft, BookOpenCheck, GraduationCap, LogOut, ShieldCheck, UserCircle2, Users } from 'lucide-react';
import type { User } from 'firebase/auth';
import { resolveAvatarUrl } from '../lib/avatar';
import { filterActiveNotices } from '../lib/notice-utils';
import { SKYVON_LOGO } from '../lib/seed-data';
import type { Batch, Course, Instructor, Notice, UserProfile } from '../lib/types';
import { AdminPortal } from './AdminPortal';
import { GuardianPortal } from './GuardianPortal';
import { InstructorPortal } from './InstructorPortal';
import { ProfileAvatar } from './ProfileAvatar';
import { ProfilePanel } from './ProfilePanel';
import { StudentPortal } from './StudentPortal';
import { ThemeToggle, type Theme } from './ThemeToggle';

export type PortalTab = 'student' | 'guardian' | 'instructor' | 'admin' | 'profile';

interface PortalShellProps {
  user: User;
  profile: UserProfile | null;
  isAdmin: boolean;
  isInstructor: boolean;
  instructorRecord: Instructor | null;
  activeTab: PortalTab;
  courses: Course[];
  batches: Batch[];
  notices: Notice[];
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onTabChange: (tab: PortalTab) => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onBackHome: () => void;
  onSignOut: () => void;
  onRefreshPublic: () => Promise<void>;
}

export function PortalShell({
  user,
  profile,
  isAdmin,
  isInstructor,
  instructorRecord,
  activeTab,
  courses,
  batches,
  notices,
  theme,
  onThemeChange,
  onTabChange,
  onProfileUpdated,
  onBackHome,
  onSignOut,
  onRefreshPublic,
}: PortalShellProps) {
  const fullName = (
    profile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Member'
  ).trim();
  const shortName = fullName.split(/\s+/)[0] || fullName;
  const effectivePhotoUrl = resolveAvatarUrl(profile, user.photoURL);
  const activeNotices = filterActiveNotices(notices);
  const roleLabel = isAdmin
    ? 'Admin'
    : isInstructor
      ? 'Instructor'
      : profile?.role === 'guardian'
        ? 'Guardian'
        : 'Student';

  const canAccessInstructor = isInstructor || isAdmin;

  const navItems: Array<{ id: PortalTab; label: string; icon: typeof GraduationCap }> = [
    { id: 'student', label: 'Student Portal', icon: GraduationCap },
    { id: 'guardian', label: 'Guardian Portal', icon: Users },
    ...(canAccessInstructor
      ? [{ id: 'instructor' as PortalTab, label: 'Instructor Portal', icon: BookOpenCheck }]
      : []),
    { id: 'profile', label: 'My Profile', icon: UserCircle2 },
    ...(isAdmin ? [{ id: 'admin' as PortalTab, label: 'Admin Workspace', icon: ShieldCheck }] : []),
  ];

  const currentLabel =
    activeTab === 'admin'
      ? 'Admin Workspace'
      : activeTab === 'instructor'
        ? 'Instructor Portal'
        : activeTab === 'guardian'
          ? 'Guardian Portal'
          : activeTab === 'profile'
            ? 'My Profile'
            : 'Student Portal';

  return (
    <div className="min-h-screen bg-[#f6f9fc] dark:bg-[#07111f] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-white dark:bg-[#0b192e] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2.5 text-base font-bold tracking-tight text-[#0b1f3a] dark:text-white whitespace-nowrap"
            >
              <img src={SKYVON_LOGO} alt="SkyVon" className="w-7 h-7 object-contain" />
              <span>SKYVON</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('profile')}
            className="hidden lg:flex w-full items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
          >
            <ProfileAvatar name={fullName} photoUrl={effectivePhotoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {fullName}
              </p>
              <p className="text-xs text-sky-700 dark:text-[#00d4ff] font-medium truncate">
                {roleLabel}
                {profile?.studentCode ? ` · ${profile.studentCode}` : ''}
              </p>
            </div>
          </button>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
          </div>
          <ThemeToggle theme={theme} onChange={onThemeChange} />
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Website
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-6 bg-white dark:bg-[#0b192e] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
            <span className="text-[#0b1f3a] dark:text-[#00d4ff] font-semibold">
              {shortName}&apos;s Portal
            </span>{' '}
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">/</span>{' '}
            <span className="text-slate-900 dark:text-white font-semibold">{currentLabel}</span>
          </p>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ProfileAvatar name={fullName} photoUrl={effectivePhotoUrl} size="sm" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[140px] truncate">
                {fullName}
              </span>
            </button>
            <div className="lg:hidden">
              <ThemeToggle theme={theme} onChange={onThemeChange} />
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="lg:hidden px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg"
            >
              Website
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="lg:hidden px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 rounded-lg"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="p-6 max-w-6xl w-full mx-auto animate-fade-in" key={activeTab}>
          {activeTab === 'profile' ? (
            <ProfilePanel
              user={user}
              profile={profile}
              isAdmin={isAdmin}
              isInstructor={isInstructor}
              instructorRecord={instructorRecord}
              courses={courses}
              onProfileUpdated={onProfileUpdated}
              onOpenInstructorPortal={() => onTabChange('instructor')}
              onRoleNavigate={(newRole) => onTabChange(newRole)}
            />
          ) : activeTab === 'admin' && isAdmin ? (
            <AdminPortal
              user={user}
              courses={courses}
              batches={batches}
              notices={notices}
              onRefreshPublic={onRefreshPublic}
            />
          ) : activeTab === 'instructor' && canAccessInstructor ? (
            <InstructorPortal
              user={user}
              profile={profile}
              isAdmin={isAdmin}
              instructorRecord={instructorRecord}
              courses={courses}
              batches={batches}
              notices={activeNotices}
              onRefreshPublic={onRefreshPublic}
              onOpenProfile={() => onTabChange('profile')}
            />
          ) : activeTab === 'guardian' ? (
            <GuardianPortal
              user={user}
              profile={profile}
              notices={activeNotices}
              onOpenProfile={() => onTabChange('profile')}
            />
          ) : (
            <StudentPortal
              user={user}
              profile={profile}
              batches={batches}
              notices={activeNotices}
              onOpenProfile={() => onTabChange('profile')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
