import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { CalendarClock, Pencil, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  addDaysFromToday,
  formatNoticeExpiry,
  getLocalTodayStr,
  isNoticeExpired,
} from '../lib/notice-utils';
import { noticeInputSchema, type Notice, type NoticeAudience } from '../lib/types';

interface NoticeManagerProps {
  user: User;
  notices: Notice[];
  onRefreshPublic: () => Promise<void>;
  onStatusMsg: (msg: string) => void;
}

const cardCls = 'bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 rounded-xl';
const inputCls =
  'w-full px-3 py-2 text-sm bg-white dark:bg-[#07111f] text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00d4ff]';

const DURATION_PRESETS = [
  { label: '1 Day', days: 1 },
  { label: '3 Days', days: 3 },
  { label: '7 Days', days: 7 },
  { label: '15 Days', days: 15 },
  { label: '30 Days', days: 30 },
];

export function NoticeManager({ user, notices, onRefreshPublic, onStatusMsg }: NoticeManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [body, setBody] = useState('');
  const [bodyBn, setBodyBn] = useState('');
  const [audience, setAudience] = useState<NoticeAudience>('all');
  const [batchCode, setBatchCode] = useState('ALL');
  const [expiresDate, setExpiresDate] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = getLocalTodayStr();

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setTitleBn('');
    setBody('');
    setBodyBn('');
    setAudience('all');
    setBatchCode('ALL');
    setExpiresDate('');
  }

  function startEdit(notice: Notice) {
    setEditingId(notice.id);
    setTitle(notice.title);
    setTitleBn(notice.titleBn || '');
    setBody(notice.body);
    setBodyBn(notice.bodyBn || '');
    setAudience(notice.audience);
    setBatchCode(notice.batchCode || 'ALL');
    setExpiresDate(notice.expiresDate || '');
    setConfirmDeleteId(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = noticeInputSchema.safeParse({
      title,
      titleBn,
      body,
      bodyBn,
      audience,
      batchCode: batchCode.trim().toUpperCase() || 'ALL',
      expiresDate,
    });

    if (!parsed.success) {
      onStatusMsg(parsed.error.issues[0]?.message || 'Check notice inputs.');
      return;
    }

    setBusy(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'notices', editingId), parsed.data);
        onStatusMsg(`Notice "${parsed.data.title}" updated.`);
      } else {
        await addDoc(collection(db, 'notices'), {
          ...parsed.data,
          authorUid: user.uid,
          createdAt: serverTimestamp(),
        });
        onStatusMsg(
          parsed.data.expiresDate
            ? `Notice published (active until ${parsed.data.expiresDate}).`
            : 'Notice published (no expiry date).',
        );
      }
      resetForm();
      await onRefreshPublic();
    } catch (err) {
      handleFirestoreError(
        err,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `notices/${editingId}` : 'notices',
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(notice: Notice) {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'notices', notice.id));
      if (editingId === notice.id) resetForm();
      setConfirmDeleteId(null);
      await onRefreshPublic();
      onStatusMsg(`Deleted notice "${notice.title}".`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notices/${notice.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={(e) => void handleSubmit(e)} className={`lg:col-span-5 ${cardCls} p-6 space-y-4`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {editingId ? 'Edit Notice' : 'Publish Notice'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          )}
        </div>

        <input
          required
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Notice title (English)"
          className={inputCls}
        />
        <input
          maxLength={200}
          value={titleBn}
          onChange={(e) => setTitleBn(e.target.value)}
          placeholder="শিরোনাম (বাংলা - ঐচ্ছিক)"
          className={inputCls}
        />
        <textarea
          required
          rows={3}
          maxLength={600}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Announcement body (English)"
          className={inputCls}
        />
        <textarea
          rows={2}
          maxLength={800}
          value={bodyBn}
          onChange={(e) => setBodyBn(e.target.value)}
          placeholder="বিস্তারিত (বাংলা - ঐচ্ছিক)"
          className={inputCls}
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Audience</span>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as NoticeAudience)}
              className={inputCls}
            >
              <option value="all">All</option>
              <option value="students">Students</option>
              <option value="guardians">Guardians</option>
            </select>
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Batch Code</span>
            <input
              maxLength={32}
              value={batchCode}
              onChange={(e) => setBatchCode(e.target.value)}
              placeholder="ALL"
              className={`${inputCls} font-mono`}
            />
          </label>
        </div>

        {/* Expiry Date & Quick Duration Controls */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#07111f] border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <CalendarClock className="w-3.5 h-3.5 text-sky-600 dark:text-[#00d4ff]" />
            <span>Notice Duration / Expiry Date</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_PRESETS.map((preset) => {
              const targetDate = addDaysFromToday(preset.days);
              const selected = expiresDate === targetDate;
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => setExpiresDate(targetDate)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                    selected
                      ? 'bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a]'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#00d4ff]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setExpiresDate('')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                expiresDate === ''
                  ? 'bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a]'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#00d4ff]'
              }`}
            >
              No Expiry
            </button>
          </div>
          <label className="block space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Show until date (inclusive — auto-removed after this date)</span>
            <input
              type="date"
              min={today}
              value={expiresDate}
              onChange={(e) => setExpiresDate(e.target.value)}
              className={`${inputCls} font-mono text-xs`}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 text-sm font-semibold text-[#0b1f3a] bg-[#00d4ff] rounded-lg hover:bg-[#4be0ff] disabled:opacity-50"
        >
          {busy ? 'Saving...' : editingId ? 'Save Notice Changes' : 'Publish Notice'}
        </button>
      </form>

      <div className={`lg:col-span-7 ${cardCls} divide-y divide-slate-200 dark:divide-slate-800`}>
        {notices.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
            No notices published yet.
          </div>
        ) : (
          notices.map((n) => {
            const expired = isNoticeExpired(n, today);
            const isDeleting = confirmDeleteId === n.id;
            return (
              <div key={n.id} className={`p-4 space-y-2 ${expired ? 'opacity-70' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400 capitalize flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>Audience: {n.audience}</span>
                      <span>·</span>
                      <span>Batch: {n.batchCode || 'ALL'}</span>
                      <span>·</span>
                      <span
                        className={
                          expired
                            ? 'text-rose-600 dark:text-rose-400 font-semibold normal-case'
                            : n.expiresDate
                              ? 'text-sky-700 dark:text-[#00d4ff] font-medium normal-case'
                              : 'normal-case'
                        }
                      >
                        {formatNoticeExpiry(n.expiresDate)}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    {n.titleBn && (
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{n.titleBn}</p>
                    )}
                    <p className="text-sm text-slate-600 dark:text-slate-300">{n.body}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isDeleting ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-md"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(n)}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 rounded-md hover:bg-rose-700 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startEdit(n)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(n.id)}
                          aria-label={`Delete ${n.title}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
