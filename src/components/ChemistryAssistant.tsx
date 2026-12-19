import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, AlertCircle, RotateCcw, BookOpen, ImagePlus, X } from 'lucide-react';
import { ElementData, Language } from '../types/element';
import { getPlatformLabels } from '../data/platformText';

type AssistantLevel = 'middle-school' | 'high-school' | 'university';
type AssistantMode = 'explain' | 'solve' | 'equation' | 'quiz';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citedElements?: string[];
  followUps?: string[];
  hasImage?: boolean;
  error?: boolean;
}

const HISTORY_STORAGE_KEY = 'pt_assistant_history_v1';
const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '').replace(/\/$/, '');

const STARTER_QUESTIONS = [
  'Why is sodium more reactive than neon?',
  'Compare chlorine and bromine.',
  'Explain electron configuration for iron (Fe).',
  'Why does atomic radius decrease across a period?',
  'What are the common uses of silicon?',
];

const MODE_OPTIONS: Array<{ id: AssistantMode; label: string }> = [
  { id: 'explain', label: 'Explain' },
  { id: 'solve', label: 'Step-by-Step' },
  { id: 'equation', label: 'Equations' },
  { id: 'quiz', label: 'Quiz Me' },
];

const LEVEL_OPTIONS: Array<{ id: AssistantLevel; label: string }> = [
  { id: 'middle-school', label: 'Middle School' },
  { id: 'high-school', label: 'High School' },
  { id: 'university', label: 'University' },
];

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-slate-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 font-mono-tabular text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function SafeMarkdown({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc list-inside space-y-1 my-1.5">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(idx);
      blocks.push(
        <h4 key={idx} className="font-semibold text-slate-900 dark:text-slate-50 mt-2 mb-1 text-sm">
          {renderInline(line.slice(4))}
        </h4>,
      );
    } else if (line.startsWith('## ')) {
      flushList(idx);
      blocks.push(
        <h3 key={idx} className="font-bold text-slate-900 dark:text-slate-50 mt-2.5 mb-1 text-sm">
          {renderInline(line.slice(3))}
        </h3>,
      );
    } else if (/^[-*]\s+/.test(line)) {
      listItems.push(line.replace(/^[-*]\s+/, ''));
    } else {
      flushList(idx);
      blocks.push(
        <p key={idx} className="leading-relaxed my-1">
          {renderInline(line)}
        </p>,
      );
    }
  });
  flushList(lines.length);

  return <div className="space-y-0.5 text-sm">{blocks}</div>;
}

interface ChemistryAssistantProps {
  elements: ElementData[];
  lang: Language;
  onInspectElement: (el: ElementData) => void;
  onOpenSources: () => void;
}

function readStoredMessages(): Message[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-30) : [];
  } catch {
    return [];
  }
}

export const ChemistryAssistant: React.FC<ChemistryAssistantProps> = ({
  elements,
  lang,
  onInspectElement,
  onOpenSources,
}) => {
  const p = getPlatformLabels(lang);
  const [messages, setMessages] = useState<Message[]>(readStoredMessages);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AssistantMode>('explain');
  const [level, setLevel] = useState<AssistantLevel>('high-school');
  const [attachedImage, setAttachedImage] = useState<{ mimeType: string; base64: string; previewUrl: string; name: string } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Please select a PNG, JPEG, or WebP image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Image must be 4 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        setUploadError('Could not read the selected image.');
        return;
      }
      setAttachedImage({
        mimeType: file.type,
        base64: result.slice(commaIdx + 1),
        previewUrl: result,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const askQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const currentImg = attachedImage;
    const userMsg: Message = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: question,
      hasImage: Boolean(currentImg),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAttachedImage(null);
    setUploadError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/assistant/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          language: lang,
          level,
          mode,
          ...(currentImg ? { image: { mimeType: currentImg.mimeType, base64: currentImg.base64 } } : {}),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        answer?: string;
        citedElements?: string[];
        followUps?: string[];
        error?: string;
      };

      if (!response.ok || !payload.answer) {
        throw new Error(payload.error || `Request failed (${response.status})`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: payload.answer!,
          citedElements: payload.citedElements,
          followUps: payload.followUps,
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach the chemistry assistant service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: `${message}${!API_BASE ? ' (Requires internet and a configured backend server.)' : ''}`,
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(input);
  };

  const handleClear = () => {
    setMessages([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const findBySymbol = (sym: string) =>
    elements.find((el) => el.symbol.toLowerCase() === sym.toLowerCase());

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {p.assistantTitle}
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {p.assistantSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSources}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{p.sources}</span>
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode & Education Level Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                mode === opt.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <span className="font-medium">Level:</span>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as AssistantLevel)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-medium"
          >
            {LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col min-h-[420px]">
        <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[56vh]">
          {messages.length === 0 ? (
            <div className="py-8 space-y-5 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Ask about periodic trends, chemical equations, or upload a chemistry diagram
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified numeric values from this app’s dataset are attached automatically when elements are mentioned. History stays on your device.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-xl mx-auto">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void askQuestion(q)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-sky-400 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white text-sm'
                      : msg.error
                        ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs'
                        : 'bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.error ? (
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{msg.content}</span>
                    </div>
                  ) : msg.role === 'user' ? (
                    <div className="space-y-1">
                      {msg.hasImage && (
                        <div className="text-[10px] opacity-85 font-medium">[Image attached]</div>
                      )}
                      <p>{msg.content}</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <SafeMarkdown content={msg.content} />
                      {msg.citedElements && msg.citedElements.length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            Grounded data:
                          </span>
                          {msg.citedElements.map((sym) => {
                            const el = findBySymbol(sym);
                            if (!el) return null;
                            return (
                              <button
                                key={sym}
                                type="button"
                                onClick={() => onInspectElement(el)}
                                className="px-2 py-0.5 rounded-md border border-sky-300/70 dark:border-sky-700/70 bg-white dark:bg-slate-900 text-[11px] font-mono-tabular font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950 cursor-pointer"
                              >
                                {el.symbol} (#{el.number})
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {msg.followUps && msg.followUps.length > 0 && (
                        <div className="pt-1 flex flex-wrap gap-1.5">
                          {msg.followUps.map((fu) => (
                            <button
                              key={fu}
                              type="button"
                              onClick={() => void askQuestion(fu)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] text-slate-600 dark:text-slate-300 hover:border-sky-400 cursor-pointer"
                            >
                              {fu}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-500 dark:text-slate-400">
                Consulting verified element data...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Image Preview / Error Strip */}
        {(attachedImage || uploadError) && (
          <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2 text-xs">
            {uploadError ? (
              <span className="text-rose-600 dark:text-rose-400">{uploadError}</span>
            ) : (
              attachedImage && (
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={attachedImage.previewUrl}
                    alt="Chemistry upload preview"
                    className="w-8 h-8 rounded object-cover border border-slate-300 dark:border-slate-700"
                  />
                  <span className="truncate text-slate-600 dark:text-slate-300">{attachedImage.name}</span>
                </div>
              )
            )}
            <button
              type="button"
              onClick={() => {
                setAttachedImage(null);
                setUploadError(null);
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Remove attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center gap-2"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 shrink-0 cursor-pointer"
            title="Attach image (PNG/JPEG/WebP, max 4 MB)"
            aria-label="Attach image"
          >
            <ImagePlus className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={800}
            placeholder={p.assistantPlaceholder}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{p.assistantSend}</span>
          </button>
        </form>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed text-center">
        {p.assistantDisclaimer}
      </p>
    </div>
  );
};
