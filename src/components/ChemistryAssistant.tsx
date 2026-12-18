import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, AlertCircle, RotateCcw, BookOpen } from 'lucide-react';
import { ElementData, Language } from '../types/element';
import { getPlatformLabels } from '../data/platformText';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citedElements?: string[];
  error?: boolean;
}

const STARTER_QUESTIONS = [
  'Why is sodium more reactive than neon?',
  'Compare chlorine and bromine.',
  'Explain electron configuration for iron (Fe).',
  'Why does atomic radius decrease across a period?',
  'What are the common uses of silicon?',
];

/**
 * Safe lightweight inline renderer for bold (**text**) and inline code (`code`) without raw HTML injection.
 */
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

export const ChemistryAssistant: React.FC<ChemistryAssistantProps> = ({
  elements,
  lang,
  onInspectElement,
  onOpenSources,
}) => {
  const p = getPlatformLabels(lang);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const askQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    const userMsg: Message = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/assistant/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, language: lang }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        answer?: string;
        citedElements?: string[];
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
          content: message,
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
              onClick={() => setMessages([])}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col min-h-[420px]">
        <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[58vh]">
          {messages.length === 0 ? (
            <div className="py-8 space-y-5 text-center">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Ask about periodic trends, element comparisons, or atomic structure
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verified numeric values from this app’s dataset are attached automatically when elements are mentioned.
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
                    <p>{msg.content}</p>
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

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={600}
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
