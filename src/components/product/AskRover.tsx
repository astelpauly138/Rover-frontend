import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, Bot, AlertCircle, Sparkles } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { useAskRover } from '../../hooks/use-ask-rover';
import type { Product } from '../../types';

interface AskRoverProps {
  product: Product;
}

export function AskRover({ product }: AskRoverProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const { messages, send, isStreaming, error } = useAskRover({
    context: { kind: 'product', product },
    initialGreeting: `Ask me anything about the ${product.name} — specs, compatibility, or application guidance.`,
  });

  useEffect(() => {
    // Auto-scroll to the latest message as it grows.
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    void send(input);
    setInput('');
  };

  return (
    <div className="rounded-2xl overflow-hidden flex flex-col h-full" style={glassCardStyle}>
      <div
        className="px-4 py-3 flex items-center gap-2.5 shrink-0"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="w-7 h-7 rounded-full bg-[rgba(255,107,53,0.12)] flex items-center justify-center">
          <Bot size={14} className="text-rover-accent" />
        </div>
        <span className="text-[13px] font-medium" style={{ color: 'var(--rover-text)' }}>Ask Rover</span>
        <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>AI assistant</span>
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
          placeholder={isStreaming ? 'Rover is typing…' : 'Ask about this product...'}
          disabled={isStreaming || error?.code === 'quota'}
          className="flex-1 px-3.5 py-[6px] rounded-full text-[12px] focus:outline-none transition-all disabled:opacity-60"
          style={{ background: 'var(--rover-surface)', color: 'var(--rover-text)' }}
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim() || error?.code === 'quota'}
          className="w-7 h-7 bg-rover-accent hover:bg-rover-accent-hover text-white rounded-full transition-colors flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ArrowUp size={14} />
        </button>
      </form>
    </div>
  );
}
