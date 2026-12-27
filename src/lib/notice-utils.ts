import type { Notice } from './types';

export const EXPIRES_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Returns today's date in YYYY-MM-DD format using the user's local timezone. */
export function getLocalTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Adds `days` to today's local date and returns YYYY-MM-DD. */
export function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(0, days - 1));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Inclusive check: a notice with expiresDate === '2026-12-31' stays active all day Dec 31 and expires on Jan 1. */
export function isNoticeExpired(notice: Pick<Notice, 'expiresDate'>, today = getLocalTodayStr()): boolean {
  const exp = notice.expiresDate?.trim();
  if (!exp || !EXPIRES_DATE_REGEX.test(exp)) return false;
  return exp < today;
}

export function filterActiveNotices(notices: Notice[]): Notice[] {
  const today = getLocalTodayStr();
  return notices.filter((n) => !isNoticeExpired(n, today));
}

export function formatNoticeExpiry(expiresDate?: string): string {
  const exp = expiresDate?.trim();
  if (!exp || !EXPIRES_DATE_REGEX.test(exp)) return 'No expiry';
  const today = getLocalTodayStr();
  if (exp < today) return `Expired (${exp})`;
  if (exp === today) return `Ends today (${exp})`;

  const [ty, tm, td] = today.split('-').map(Number);
  const [ey, em, ed] = exp.split('-').map(Number);
  const diffMs = Date.UTC(ey, em - 1, ed) - Date.UTC(ty, tm - 1, td);
  const diffDays = Math.round(diffMs / 86400000);
  if (diffDays === 1) return `Until ${exp} (1 day left)`;
  return `Until ${exp} (${diffDays} days left)`;
}
