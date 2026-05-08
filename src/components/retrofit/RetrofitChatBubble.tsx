import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Bot, Lock, Replace, AlertCircle, Sparkles } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useAskRover, type AskRoverContext } from '../../hooks/use-ask-rover';
import type { BOMItem } from '../../data/retrofit';

interface RetrofitChatBubbleProps {
  activeItem: BOMItem | null;
}

export function RetrofitChatBubble({ activeItem }: RetrofitChatBubbleProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Build the retrofit context (or fall back to general when nothing selected).
  const context = useMemo(() => {
    if (
      activeItem &&
      activeItem.recommendedPartNumber &&
      activeItem.recommendedName
    ) {
      return {
        kind: 'retrofit' as const,
        retrofit: {
          oldPart: {
            partNumber: activeItem.originalPartNumber,
            name: activeItem.originalName,
            manufacturer: activeItem.manufacturer,
          },
          newPart: {
            partNumber: activeItem.recommendedPartNumber,
            name: activeItem.recommendedName,
            manufacturer: activeItem.recommendedManufacturer ?? undefined,
          },
        },
      };
    }
    return { kind: 'general' as const };
  }, [activeItem]);

  const initialGreeting = activeItem
    ? `I'm locked to the migration from ${activeItem.originalPartNumber} → ${activeItem.recommendedPartNumber ?? 'N/A'}. Ask me about wiring, program migration, cabinet fit, or procurement.`
    : 'Select a part in the review table to lock context. I can help with wiring, program migration, cabinet fit, and procurement.';

  // The hook keeps history per its lifetime; remount when the active item
  // changes so the greeting + memory match the new context.
  const key = activeItem?.id ?? 'no-item';
  return (
    <ChatPanel
      key={key}
      activeItem={activeItem}
      input={input}
      setInput={setInput}
      scrollRef={scrollRef}
      context={context}
      initialGreeting={initialGreeting}
    />
  );
}

// Inner component so the `key` strategy above triggers a fresh hook state.
function ChatPanel({
  activeItem,
  input,
  setInput,
  scrollRef,
  context,
  initialGreeting,
}: {
  activeItem: BOMItem | null;
  input: string;
  setInput: (s: string) => void;
  scrollRef: React.MutableRefObject<HTMLDivElement | null>;
  context: AskRoverContext;
  initialGreeting: string;
}) {
  const { messages, send, isStreaming, error } = useAskRover({
    context,
    initialGreeting,
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, scrollRef]);

  const canSend = !isStreaming && !!activeItem && error?.code !== 'quota';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !canSend) return;
    void send(input);
    setInput('');
  };

  return (
    <div className="rounded-2xl overflow-hidden flex flex-col h-full" style={glassCardStyle}>
      <div
        className="px-4 py-3 flex items-start gap-2.5 shrink-0"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="w-7 h-7 rounded-full bg-rover-accent/10 flex items-center justify-center shrink-0">
          <Bot size={14} className="text-rover-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>
              Ask Rover
            </span>
            <div className="flex items-center gap-1 px-1.5 py-[1px] rounded-full bg-rover-accent/10">
              <Lock size={8} className="text-rover-accent" />
              <span className="text-[9px] font-semibold text-rover-accent uppercase tracking-wider">
                Migration
              </span>
            </div>
          </div>
          {activeItem ? (
            <div className="flex items-center gap-1 mt-0.5">
              <Replace size={9} style={{ color: 'var(--rover-text-tertiary)' }} />
              <span
                className="text-[10px] font-mono truncate"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                {activeItem.originalPartNumber} → {activeItem.recommendedPartNumber}
              </span>
            </div>
          ) : (
            <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              No context selected
            </span>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 px-4 py-3 space-y-2.5 overflow-y-auto">
        {messages.map((msg, i) => {
          const isLast = i === messages.length - 1;
          const isStreamingThis = isStreaming && isLast && msg.role === 'assistant';
          return (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[12px] leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user' ? 'bg-rover-accent text-white' : ''
                }`}
                style={
                  msg.role === 'assistant'
                    ? { background: 'var(--rover-surface)', color: 'var(--rover-text-secondary)' }
                    : undefined
                }
              >
                {msg.content}
                {isStreamingThis && (
                  <span
                    className="inline-block w-1.5 h-3 align-middle ml-0.5 animate-pulse"
                    style={{ background: 'var(--rover-text-tertiary)' }}
                  />
                )}
              </div>
            </div>
          );
        })}

        {error && (
          <div
            className="flex flex-col gap-1.5 px-3 py-2.5 rounded-xl text-[12px]"
            style={{
              background:
                error.code === 'quota'
                  ? 'rgba(255, 214, 10, 0.08)'
                  : 'rgba(255, 69, 58, 0.08)',
              color: error.code === 'quota' ? '#ffd60a' : '#ff453a',
            }}
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={13} className="shrink-0 mt-0.5" />
              <span>{error.message}</span>
            </div>
            {error.code === 'quota' && (
              <Link
                to="/plans"
                className="inline-flex items-center gap-1 self-start mt-0.5 text-[11px] font-medium"
                style={{ color: '#5ab0ff' }}
              >
                <Sparkles size={11} />
                View premium plans →
              </Link>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="px-3 py-2.5 flex gap-2 items-center shrink-0"
        style={{ borderTop: '1px solid var(--rover-glass-border)' }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            !activeItem
              ? 'Select a part first...'
              : isStreaming
                ? 'Rover is typing…'
                : 'Ask about this migration...'
          }
          disabled={!canSend}
          className="flex-1 px-3.5 py-[6px] rounded-full text-[12px] focus:outline-none transition-all disabled:opacity-50"
          style={{ background: 'var(--rover-surface)', color: 'var(--rover-text)' }}
        />
        <button
          type="submit"
          disabled={!canSend || !input.trim()}
          className="w-7 h-7 bg-rover-accent hover:bg-rover-accent-hover text-white rounded-full transition-colors flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ArrowUp size={14} />
        </button>
      </form>
    </div>
  );
}

