/**
 * SkyVon Tech Academy — Self-Contained AI Chatbot Widget.
 *
 * Easy Removal Guide:
 * 1. Delete `/src/chatbot/`, `/server.ts`, `/netlify/functions/chat.ts`, and `/netlify.toml`.
 * 2. Remove the import and `<SkyVonChatbot ... />` line in `src/App.tsx`.
 * 3. Restore `"dev": "vite --port=3000 --host=0.0.0.0"` in `package.json`.
 */

import {
  MessageCircle,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { WHATSAPP_DISPLAY, WHATSAPP_URL } from '../lib/firebase';
import { SKYVON_LOGO } from '../lib/seed-data';
import type { Batch, Course, Language, Notice } from '../lib/types';
import {
  MAX_BATCHES_CONTEXT,
  MAX_COURSES_CONTEXT,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_LENGTH,
  MAX_NOTICES_CONTEXT,
  type ChatApiError,
  type ChatApiSuccess,
  type ChatMessage,
} from './chat-contract';

interface SkyVonChatbotProps {
  courses: Course[];
  batches: Batch[];
  notices: Notice[];
  lang: Language;
  onApplyCourse?: () => void;
}

const QUICK_PROMPTS: Record<Language, string[]> = {
  en: [
    'Which courses & fees are available?',
    'Show me current batch schedules',
    'Which course fits a beginner?',
    'Location & admission process?',
  ],
  bn: [
    'কোর্স ও ফি সম্পর্কে জানতে চাই',
    'চলমান ব্যাচের সময়সূচি কী?',
    'নতুনদের জন্য কোন কোর্স ভালো?',
    'ঠিকানা ও ভর্তির নিয়ম কী?',
  ],
};

function renderInlineFormatting(line: string, lineKey: string): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|https:\/\/[^\s)]+)/g);
  return tokens.map((token, idx) => {
    const key = `${lineKey}-${idx}`;
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={key} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (/^https:\/\/[^\s)]+$/.test(token)) {
      let cleanUrl = token;
      let trailing = '';
      while (/[.,;:!?]$/.test(cleanUrl)) {
        trailing = cleanUrl.slice(-1) + trailing;
        cleanUrl = cleanUrl.slice(0, -1);
      }
      const isAllowedSafeLink =
        /^https:\/\/(wa\.me|maps\.google\.com|www\.google\.com\/maps|skyvon)/i.test(cleanUrl);
      if (isAllowedSafeLink) {
        return (
          <span key={key}>
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#00d4ff] underline-offset-2 text-sky-700 dark:text-[#00d4ff] hover:opacity-80 break-all"
            >
              {cleanUrl.startsWith('https://wa.me') ? `WhatsApp (${WHATSAPP_DISPLAY})` : 'Open Link'}
            </a>
            {trailing}
          </span>
        );
      }
    }
    return <span key={key}>{token}</span>;
  });
}

function SafeMessageText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${idx}`} className="h-1" />;
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`ln-${idx}`} className="flex items-start gap-2 pl-0.5">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#00d4ff] shrink-0" />
              <span>{renderInlineFormatting(bulletMatch[1], `ln-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`ln-${idx}`}>{renderInlineFormatting(line, `ln-${idx}`)}</p>;
      })}
    </div>
  );
}

export function SkyVonChatbot({
  courses,
  batches,
  notices,
  lang,
  onApplyCourse,
}: SkyVonChatbotProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');

  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const publicContext = useMemo(() => {
    const safeCourses = courses
      .filter((c) => c.isPublished !== false)
      .slice(0, MAX_COURSES_CONTEXT)
      .map((c) => ({
        title: c.title,
        titleBn: c.titleBn || '',
        subtitle: c.subtitle || '',
        category: c.category || '',
        audience: c.audience || '',
        durationWeeks: Number(c.durationWeeks) || 0,
        feeBdt: Number(c.feeBdt) || 0,
        discountFeeBdt: Number(c.discountFeeBdt) || 0,
        mode: c.mode || 'hybrid',
        syllabus: Array.isArray(c.syllabus) ? c.syllabus.slice(0, 8) : [],
        projects: Array.isArray(c.projects) ? c.projects.slice(0, 6) : [],
      }));

    const safeBatches = batches.slice(0, MAX_BATCHES_CONTEXT).map((b) => ({
      batchCode: b.batchCode,
      courseTitle: b.courseTitle,
      mode: b.mode || 'hybrid',
      scheduleText: b.scheduleText || '',
      campusRoom: b.campusRoom || '',
      status: b.status || 'open',
    }));

    const safeNotices = notices
      .filter((n) => !n.batchId && (!n.batchCode || n.batchCode.toUpperCase() === 'ALL'))
      .slice(0, MAX_NOTICES_CONTEXT)
      .map((n) => ({
        title: n.title,
        body: (n.body || '').slice(0, 400),
        expiresDate: n.expiresDate || '',
      }));

    return { courses: safeCourses, batches: safeBatches, notices: safeNotices };
  }, [courses, batches, notices]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [open, messages, loading, errorMsg]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  async function sendMessage(rawText: string, appendUserBubble = true) {
    const clean = rawText.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!clean || loading) return;

    setErrorMsg('');
    setLastFailedPrompt('');
    if (appendUserBubble) {
      setInput('');
    }

    const historySnapshot = messages.slice(-MAX_HISTORY_MESSAGES);
    if (appendUserBubble) {
      setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    }
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          lang,
          history: historySnapshot,
          context: publicContext,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | ChatApiSuccess
        | ChatApiError
        | null;

      if (!response.ok || !data || !('reply' in data)) {
        const msg =
          data && 'error' in data
            ? data.error
            : lang === 'bn'
              ? 'সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
              : response.status === 502 || response.status === 504
                ? 'The AI Assistant took too long to respond. Please try again in a moment.'
                : 'Could not reach the AI Assistant right now. Please try again.';
        setErrorMsg(msg);
        setLastFailedPrompt(clean);
        return;
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch {
      setErrorMsg(
        lang === 'bn'
          ? 'নেটওয়ার্ক সমস্যা হয়েছে। ইন্টারনেট সংযোগ চেক করে আবার চেষ্টা করুন।'
          : 'Network error. Please check your connection and try again.',
      );
      setLastFailedPrompt(clean);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendMessage(input, true);
  }

  function handleClearChat() {
    setMessages([]);
    setErrorMsg('');
    setLastFailedPrompt('');
    inputRef.current?.focus();
  }

  const greetingText =
    lang === 'bn'
      ? 'আসসালামু আলাইকুম! আমি SkyVon AI। আমাদের কোর্স, ফি, ডিসকাউন্ট, ব্যাচ সময়সূচি বা ভর্তি নিয়ে যা জানতে চান, বাংলায় বা ইংরেজিতে জিজ্ঞাসা করুন।'
      : 'Welcome to SkyVon Tech Academy! Ask me anything about our courses, fees, discounts, batch schedules, or admissions in English or Bangla.';

  return (
    <>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="SkyVon AI Assistant"
          className="fixed top-[130px] right-4 left-4 sm:left-auto sm:right-6 sm:top-[132px] z-50 sm:w-[390px] h-[min(560px,calc(100vh-148px))] flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-700/80 shadow-2xl shadow-[#0b1f3a]/25 dark:shadow-black/60 animate-fade-in"
        >
          {/* Header */}
          <div className="bg-[#0b1f3a] px-4 py-3.5 flex items-center justify-between gap-3 border-b border-[#163156] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white p-1.5 ring-2 ring-[#00d4ff]/50 flex items-center justify-center shrink-0">
                <img
                  src={SKYVON_LOGO}
                  alt="SkyVon logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-white leading-tight truncate">
                  SkyVon AI Assistant
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  {lang === 'bn' ? 'কোর্স, ফি ও ভর্তির সহায়ক' : 'Courses, fees & admissions help'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  title={lang === 'bn' ? 'চ্যাট মুছুন' : 'Clear chat'}
                  aria-label={lang === 'bn' ? 'চ্যাট মুছুন' : 'Clear chat'}
                  className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'bn' ? 'বন্ধ করুন' : 'Close chat'}
                className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#f6f9fc] dark:bg-[#07111f]">
            {/* Greeting bubble */}
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <img
                  src={SKYVON_LOGO}
                  alt="SkyVon"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                {greetingText}
              </div>
            </div>

            {/* Quick starter suggestions */}
            {messages.length === 0 && !loading && (
              <div className="pl-9 flex flex-wrap gap-1.5 pt-0.5">
                {QUICK_PROMPTS[lang].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt, true)}
                    className="text-left px-3 py-1.5 text-xs font-medium text-[#0b1f3a] dark:text-[#00d4ff] bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-700 hover:border-[#00d4ff] dark:hover:border-[#00d4ff] rounded-full transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Conversation history */}
            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={`m-${idx}`} className="flex justify-end">
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a] text-[13px] font-medium leading-relaxed break-words">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={`m-${idx}`} className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <img
                      src={SKYVON_LOGO}
                      alt="SkyVon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 text-[13px] leading-relaxed text-slate-700 dark:text-slate-200">
                    <SafeMessageText text={msg.text} />
                  </div>
                </div>
              ),
            )}

            {/* Typing Indicator */}
            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                  <img
                    src={SKYVON_LOGO}
                    alt="SkyVon"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white dark:bg-[#0d1c32] border border-slate-200 dark:border-slate-800 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d4ff] animate-bounce [animation-delay:-0.25s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d4ff] animate-bounce [animation-delay:-0.12s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00d4ff] animate-bounce" />
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorMsg && (
              <div
                role="alert"
                className="ml-9 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 space-y-2"
              >
                <p>{errorMsg}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedPrompt, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold bg-amber-200/70 dark:bg-amber-900 rounded-md hover:opacity-80"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {lang === 'bn' ? 'আবার চেষ্টা' : 'Retry'}
                    </button>
                  )}
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700"
                  >
                    <MessageCircle className="w-3 h-3" />
                    WhatsApp
                  </a>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Utility Strip */}
          <div className="px-4 py-2 bg-white dark:bg-[#0d1c32] border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] shrink-0">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <MessageCircle className="w-3 h-3" />
              WhatsApp: {WHATSAPP_DISPLAY}
            </a>
            {onApplyCourse && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onApplyCourse();
                }}
                className="font-semibold text-sky-700 dark:text-[#00d4ff] hover:underline"
              >
                {lang === 'bn' ? 'ভর্তি ফরম →' : 'Admission Form →'}
              </button>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="px-3 py-3 bg-white dark:bg-[#0d1c32] border-t border-slate-200 dark:border-slate-800 flex items-end gap-2 shrink-0"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={MAX_MESSAGE_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(input, true);
                }
              }}
              placeholder={
                lang === 'bn'
                  ? 'আপনার প্রশ্ন লিখুন...'
                  : 'Ask about courses, fees, or batches...'
              }
              className="flex-1 resize-none max-h-24 px-3 py-2 text-sm bg-[#f6f9fc] dark:bg-[#07111f] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00d4ff]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={lang === 'bn' ? 'পাঠান' : 'Send message'}
              className="w-10 h-10 rounded-xl bg-[#00d4ff] text-[#0b1f3a] flex items-center justify-center hover:bg-[#4be0ff] disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button (Top-right directly under navbar) */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close SkyVon AI Assistant' : 'Open SkyVon AI Assistant'}
        className={`fixed top-[76px] right-4 sm:top-[78px] sm:right-6 ${open ? 'z-50 px-4' : 'z-30 pl-2.5 pr-4'} h-11 rounded-full bg-[#0b1f3a] dark:bg-[#00d4ff] text-white dark:text-[#0b1f3a] border border-[#163156] dark:border-transparent shadow-lg shadow-[#0b1f3a]/25 hover:scale-[1.03] active:scale-[0.98] transition-all inline-flex items-center gap-2 font-semibold text-sm`}
      >
        {open ? (
          <>
            <X className="w-4 h-4" />
            <span>{lang === 'bn' ? 'বন্ধ' : 'Close'}</span>
          </>
        ) : (
          <>
            <span className="w-6 h-6 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 shadow-sm">
              <img
                src={SKYVON_LOGO}
                alt="SkyVon logo"
                className="w-full h-full object-contain"
              />
            </span>
            <span>{lang === 'bn' ? 'AI সহায়ক' : 'Ask AI'}</span>
          </>
        )}
      </button>
    </>
  );
}
