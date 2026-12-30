import { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  FileText,
  HelpCircle,
  ListChecks,
  Loader2,
  MessageCircleQuestion,
  Sparkles,
  Wand2,
} from 'lucide-react';

const API_URL = 'https://briefready-bmu6.onrender.com/review';
const MAX_CHARS = 5000;

type Status = 'Confirmed' | 'Unclear' | 'Missing';

interface ReviewItem {
  label: string;
  status: Status;
  quote: string;
}

interface ReviewResponse {
  items: ReviewItem[];
  brief: string;
  checklist: string[];
  questions: string[];
}

const EXAMPLES: string[] = [
  "Hey, we need a website for our coffee shop. Nothing fancy, just something modern. We'd like it to have our menu and maybe online ordering. Budget is around $2000. Need it live by next month ideally. Our cousin did a logo but we're not sure of the file format.",
  "I need help with a mobile app for my fitness coaching business. Clients should be able to track workouts and I want to send them plans. I have a domain already. Let me know what you need from me.",
  "Looking for someone to redesign our online store. Sales have been flat and the site looks dated. We sell handmade candles, about 80 products. Checkout is a mess and people abandon carts. Our current platform is an old WordPress install.",
];

const STATUS_META: Record<Status, { label: string; icon: typeof CheckCircle2; card: string; dot: string; badge: string; section: string }> = {
  Confirmed: {
    label: 'Confirmed',
    icon: CheckCircle2,
    card: 'border-emerald-200 hover:border-emerald-300 hover:shadow-emerald-100/70',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    section: 'border border-emerald-200/70 border-l-4 border-l-emerald-500 bg-emerald-50/60',
  },
  Unclear: {
    label: 'Unclear',
    icon: HelpCircle,
    card: 'border-amber-200 hover:border-amber-300 hover:shadow-amber-100/70',
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    section: 'border border-amber-200/70 border-l-4 border-l-amber-500 bg-amber-50/60',
  },
  Missing: {
    label: 'Missing',
    icon: AlertTriangle,
    card: 'border-rose-200 hover:border-rose-300 hover:shadow-rose-100/70',
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    section: 'border border-rose-200/70 border-l-4 border-l-rose-500 bg-rose-50/60',
  },
};

interface Highlight {
  start: number;
  end: number;
}

function findQuoteInText(text: string, quote: string): Highlight | null {
  const trimmed = quote.trim();
  if (!trimmed) return null;
  const lowerText = text.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const idx = lowerText.indexOf(lowerQuote);
  if (idx === -1) return null;
  return { start: idx, end: idx + trimmed.length };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findQuoteLoose(text: string, quote: string): Highlight | null {
  const exact = findQuoteInText(text, quote);
  if (exact) return exact;
  const trimmed = quote.trim();
  if (!trimmed) return null;
  // Fall back to matching the first ~6 words of the quote, whitespace-flexible.
  const words = trimmed.split(/\s+/).slice(0, 6).map(escapeRegExp);
  if (words.length === 0) return null;
  const pattern = new RegExp(words.join('\\s+'), 'i');
  const m = pattern.exec(text);
  if (!m) return null;
  return { start: m.index, end: m.index + m[0].length };
}

function HighlightedRequest({ text, highlight }: { text: string; highlight: Highlight | null }) {
  if (!text) {
    return (
      <p className="text-sm text-slate-400 italic leading-relaxed">
        Your original request will appear here exactly as you typed it.
      </p>
    );
  }
  if (!highlight) {
    return (
      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{text}</p>
    );
  }
  return (
    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
      {text.slice(0, highlight.start)}
      <mark
        key={`${highlight.start}-${highlight.end}`}
        className="bg-indigo-100 text-indigo-900 rounded px-0.5 ring-2 ring-indigo-300 transition-colors duration-500"
      >
        {text.slice(highlight.start, highlight.end)}
      </mark>
      {text.slice(highlight.end)}
    </p>
  );
}

function StatusCard({
  item,
  onSelect,
  isDimmed,
}: {
  item: ReviewItem;
  onSelect: (quote: string) => void;
  isDimmed: boolean;
}) {
  const meta = STATUS_META[item.status];
  const Icon = meta.icon;
  const clickable = Boolean(item.quote && item.quote.trim());

  return (
    <button
      type="button"
      onClick={clickable ? () => onSelect(item.quote) : undefined}
      disabled={!clickable}
      className={`w-full text-left rounded-xl border bg-white p-4 shadow-sm transition-all duration-200 ${
        meta.card
      } ${clickable ? 'cursor-pointer hover:shadow-md' : 'cursor-default'} ${
        isDimmed ? 'opacity-40' : 'opacity-100'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-full ${meta.badge} ring-1`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-slate-800 leading-snug">{item.label}</p>
          {clickable && (
            <p className="mt-1.5 text-xs text-slate-400 truncate italic">"{item.quote}"</p>
          )}
        </div>
        {clickable && (
          <span className="shrink-0 text-slate-300">
            <ChevronRight className="h-4 w-4" />
          </span>
        )}
      </div>
    </button>
  );
}

function CopyButton({
  text,
  label,
  disabled,
}: {
  getText: () => string;
  label: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text());
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // Clipboard unavailable; do nothing.
        }
      }}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <ClipboardCopy className="h-4 w-4 text-slate-400" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function GroupSection({
  status,
  items,
  activeQuote,
  onSelect,
}: {
  status: Status;
  items: ReviewItem[];
  activeQuote: string | null;
  onSelect: (quote: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  if (items.length === 0) return null;
  return (
    <section className={`rounded-2xl shadow-sm ${meta.section}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2.5 px-4 py-3 text-left"
      >
        {open ? (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-400" />
        )}
        <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${meta.badge} ring-1`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-sm font-semibold text-slate-800">{meta.label}</span>
        <span className="ml-auto text-xs font-medium text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
          {items.length}
        </span>
      </button>
      {open && (
        <div className="flex flex-col gap-2 px-3 pb-3">
          {items.map((item, i) => (
            <StatusCard
              key={`${item.label}-${i}`}
              item={item}
              onSelect={onSelect}
              isDimmed={activeQuote !== null && item.quote.trim().toLowerCase() !== activeQuote?.trim().toLowerCase()}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function App() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewResponse | null>(null);
  const [brief, setBrief] = useState('');
  const [questions, setQuestions] = useState('');
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const requestRef = useRef<HTMLDivElement | null>(null);

  const grouped = useMemo(() => {
    const g: Record<Status, ReviewItem[]> = { Confirmed: [], Unclear: [], Missing: [] };
    result?.items.forEach((it) => {
      const status: Status = it.status === 'Confirmed' || it.status === 'Unclear' || it.status === 'Missing' ? it.status : 'Unclear';
      g[status].push({ ...it, status });
    });
    return g;
  }, [result]);

  const highlight = useMemo(
    () => (activeQuote ? findQuoteLoose(input, activeQuote) : null),
    [activeQuote, input]
  );

  const counts = useMemo(
    () => ({
      Confirmed: grouped.Confirmed.length,
      Unclear: grouped.Unclear.length,
      Missing: grouped.Missing.length,
      total: result ? result.items.length : 0,
    }),
    [grouped, result]
  );

  const handleSelect = useCallback((quote: string) => {
    setActiveQuote((prev) => (prev && prev.trim().toLowerCase() === quote.trim().toLowerCase() ? null : quote));
  }, []);

  const handleReview = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setLoading(true);
    setError(null);
    setActiveQuote(null);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        throw new Error(`The review server responded with an error (${res.status}).`);
      }
      const data: unknown = await res.json();
      if (
        !data ||
        typeof data !== 'object' ||
        !Array.isArray((data as ReviewResponse).items) ||
        typeof (data as ReviewResponse).brief !== 'string' ||
        !Array.isArray((data as ReviewResponse).checklist) ||
        !Array.isArray((data as ReviewResponse).questions)
      ) {
        throw new Error('The server returned an unexpected response. Please try again.');
      }
      const review = data as ReviewResponse;
      setResult(review);
      setBrief(review.brief);
      setQuestions(review.questions.join('\n'));
      setChecked(new Set());
    } catch (e) {
      setResult(null);
      setError(
        e instanceof Error && e.message
          ? e.message
          : 'Something went wrong contacting the review server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleExample = () => {
    const current = input;
    const others = EXAMPLES.filter((e) => e !== current);
    const pick = others[Math.floor(Math.random() * others.length)];
    setInput(pick);
    setResult(null);
    setError(null);
    setActiveQuote(null);
  };

  const toggleCheck = (i: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
      }
      return next;
    });
  };

  const scrollToHighlight = () => {
    requestRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f1eefb] via-[#f7f5fc] to-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gradient-to-r from-indigo-800 via-indigo-700 to-violet-700 shadow-lg shadow-indigo-200/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <Sparkles className="h-5 w-5 text-white" />
              </span>
              <span className="text-lg font-bold tracking-tight text-white">BriefReady</span>
            </div>
            <p className="hidden sm:block text-sm text-indigo-100 font-medium">
              Vague request in, clear brief out.
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Hero */}
        <div className="mx-auto max-w-2xl text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
            Vague request in,{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-violet-500 bg-clip-text text-transparent">clear brief out.</span>
          </h1>
          <p className="mt-3 text-base text-slate-500 leading-relaxed">
            Paste any messy client request. BriefReady pulls out what's confirmed, what's unclear,
            and what's missing — then drafts a brief you can send.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 lg:gap-8 items-start">
          {/* Left column */}
          <div className="flex flex-col gap-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-md shadow-indigo-100/60">
              <div className="flex items-center justify-between gap-2 mb-3">
                <label htmlFor="request" className="text-sm font-semibold text-slate-800">
                  Original request
                </label>
                <span
                  className={`text-xs font-medium tabular-nums ${
                    input.length > MAX_CHARS ? 'text-rose-500' : 'text-slate-400'
                  }`}
                >
                  {input.length}/{MAX_CHARS}
                </span>
              </div>
              <textarea
                id="request"
                value={input}
                maxLength={MAX_CHARS}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste the client's email, message or notes here…"
                rows={9}
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-700 placeholder:text-slate-400 leading-relaxed outline-none transition-colors focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              />
              <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-400 leading-relaxed">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                Text is sent to a third-party AI. Remove personal details.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReview}
                  disabled={!input.trim() || loading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-300/50 transition-all hover:from-indigo-700 hover:to-violet-700 hover:shadow-lg hover:shadow-indigo-300/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:from-slate-300 disabled:to-slate-300"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reviewing…
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      Review request
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleExample}
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40"
                >
                  <Sparkles className="h-4 w-4 text-indigo-400" />
                  Try an example
                </button>
              </div>
              {error && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                  <p className="flex items-start gap-2 text-sm text-rose-700 leading-relaxed">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                  </p>
                </div>
              )}
            </div>

            <div ref={requestRef} className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-md shadow-indigo-100/60">
              <h2 className="text-sm font-semibold text-slate-800 mb-3">
                Quoted source (click a card to highlight)
              </h2>
              <HighlightedRequest text={input} highlight={highlight} />
            </div>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-5">
            {loading && (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-6 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-indigo-500" />
                <p className="mt-3 text-sm font-medium text-indigo-900">Reviewing your request…</p>
                <p className="mt-1 text-xs text-indigo-500">
                  The server may take a minute to wake up
                </p>
              </div>
            )}

            {!loading && !result && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/50 p-10 text-center">
                <FileText className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-4 text-sm font-medium text-slate-500">
                  Your brief will appear here.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Paste a request on the left and click "Review request".
                </p>
              </div>
            )}

            {!loading && result && (
              <>
                {/* Count summary */}
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      ['Confirmed', counts.Confirmed, 'bg-emerald-500'],
                      ['Unclear', counts.Unclear, 'bg-amber-500'],
                      ['Missing', counts.Missing, 'bg-rose-500'],
                    ] as const
                  ).map(([label, n, bar]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-white/80 bg-white/90 px-4 py-3 shadow-md shadow-indigo-100/50"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${bar}`} />
                        <span className="text-xs font-medium text-slate-500">{label}</span>
                      </div>
                      <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{n}</p>
                    </div>
                  ))}
                </div>

                {/* Cards */}
                <div className="flex flex-col gap-3">
                  {(['Confirmed', 'Unclear', 'Missing'] as Status[]).map((status) => (
                    <GroupSection
                      key={status}
                      status={status}
                      items={grouped[status]}
                      activeQuote={activeQuote}
                      onSelect={(q) => {
                        handleSelect(q);
                        scrollToHighlight();
                      }}
                    />
                  ))}
                </div>

                {/* Editable brief */}
                <div className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-md shadow-indigo-100/60">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <FileText className="h-4 w-4 text-indigo-500" />
                      Brief
                    </h2>
                    <CopyButton getText={() => brief} label="Copy brief" />
                  </div>
                  <textarea
                    value={brief}
                    onChange={(e) => setBrief(e.target.value)}
                    rows={10}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-700 leading-relaxed outline-none transition-colors focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                  />
                </div>

                {/* Checklist */}
                <div className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-md shadow-indigo-100/60">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
                    <ListChecks className="h-4 w-4 text-indigo-500" />
                    Checklist
                  </h2>
                  <div className="flex flex-col gap-1.5">
                    {result.checklist.map((item, i) => (
                      <label
                        key={`check-${i}`}
                        className="flex items-start gap-3 rounded-lg px-2 py-1.5 cursor-pointer transition-colors hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked.has(i)}
                          onChange={() => toggleCheck(i)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span
                          className={`text-sm leading-relaxed transition-colors ${
                            checked.has(i) ? 'text-slate-400 line-through' : 'text-slate-700'
                          }`}
                        >
                          {item}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Editable questions */}
                <div className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-md shadow-indigo-100/60">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                      <MessageCircleQuestion className="h-4 w-4 text-indigo-500" />
                      Client questions
                    </h2>
                    <CopyButton getText={() => questions} label="Copy questions" />
                  </div>
                  <textarea
                    value={questions}
                    onChange={(e) => setQuestions(e.target.value)}
                    rows={Math.max(4, Math.min(12, result.questions.length + 1))}
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-slate-700 leading-relaxed outline-none transition-colors focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-indigo-100/70 py-6">
        <p className="text-center text-xs text-slate-400">
          BriefReady — Vague request in, clear brief out.
        </p>
      </footer>
    </div>
  );
}
