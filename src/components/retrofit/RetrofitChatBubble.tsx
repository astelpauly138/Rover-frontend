import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowUp, Bot, Lock, AlertCircle } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import {
  useChatMessages,
  useChatSend,
  type ChatMessage,
} from '../../hooks/use-chat';

interface RetrofitChatBubbleProps {
  /** Active retrofit session_id — chat messages are pinned to it. */
  sessionId: string | null;
}

export function RetrofitChatBubble({ sessionId }: RetrofitChatBubbleProps) {
  // Remount on session switch so optimistic + history reset cleanly.
  return <ChatPanel key={sessionId ?? 'no-session'} sessionId={sessionId} />;
}

function ChatPanel({ sessionId }: { sessionId: string | null }) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // POST /chat with type='retrofit_chat' and the retrofit session_id.
  const { send, isSending, error, optimistic } = useChatSend({
    sessionId,
    type: 'retrofit_chat',
  });

  // Load existing retrofit_chat history for this session (after a reload).
  const messagesQuery = useChatMessages(sessionId, 'retrofit_chat');
  const persisted = messagesQuery.data ?? [];

  // Render persisted history first, then any optimistic turns sent in this
  // mount that aren't already covered by the persisted refetch.
  const messages: ChatMessage[] = useMemo(() => {
    if (optimistic.length === 0) return persisted;
    if (persisted.length >= optimistic.length) return persisted;
    return [...persisted, ...optimistic.slice(persisted.length)];
  }, [persisted, optimistic]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, isSending]);

  const canSend = !isSending && Boolean(sessionId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !canSend) return;
    const text = input;
    setInput('');
    await send(text);
  };

  const showWaitingDots =
    isSending && messages[messages.length - 1]?.role === 'user';

  return (
    <div
      className="rounded-2xl overflow-hidden flex flex-col h-full"
      style={glassCardStyle}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-start gap-2.5 shrink-0"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="w-7 h-7 rounded-full bg-rover-accent/10 flex items-center justify-center shrink-0">
          <Bot size={14} className="text-rover-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="text-[13px] font-medium"
              style={{ color: 'var(--rover-text)' }}
            >
              Ask Rover
            </span>
            <div className="flex items-center gap-1 px-1.5 py-[1px] rounded-full bg-rover-accent/10">
              <Lock size={8} className="text-rover-accent" />
              <span className="text-[9px] font-semibold text-rover-accent uppercase tracking-wider">
                Retrofit chat
              </span>
            </div>
          </div>
          {sessionId ? (
            <span
              className="text-[10px] font-mono"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              session {sessionId.slice(0, 8)}…
            </span>
          ) : (
            <span
              className="text-[10px]"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Analyze a part to start chatting
            </span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 px-4 py-3 space-y-2.5 overflow-y-auto">
        {!sessionId && (
          <p
            className="text-[12px] text-center pt-8 leading-relaxed"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            Once you submit a retrofit query, you can chat here about wiring,
            programming, panel fit, procurement — anything anchored to that
            retrofit session.
          </p>
        )}

        {sessionId &&
          messages.length === 0 &&
          !isSending &&
          !messagesQuery.isLoading && (
            <p
              className="text-[12px] text-center pt-8 leading-relaxed"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Ask anything about this retrofit. Replies stay pinned to the
              same session.
            </p>
          )}

        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id ?? `pending-${i}`}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[12px] leading-relaxed ${
                  isUser ? 'whitespace-pre-wrap' : 'chat-md'
                }`}
                style={
                  isUser
                    ? { background: 'var(--rover-accent)', color: 'white' }
                    : { background: 'var(--rover-surface)', color: 'var(--rover-text)' }
                }
              >
                {isUser ? (
                  msg.content
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => (
                        <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>
                      ),
                      ul: ({ children }) => (
                        <ul className="list-disc pl-4 my-1.5 space-y-0.5">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal pl-4 my-1.5 space-y-0.5">{children}</ol>
                      ),
                      li: ({ children }) => <li className="leading-snug">{children}</li>,
                      strong: ({ children }) => (
                        <strong className="font-semibold">{children}</strong>
                      ),
                      em: ({ children }) => <em className="italic">{children}</em>,
                      code: ({ children }) => (
                        <code
                          className="px-1 py-0.5 rounded text-[11px] font-mono"
                          style={{ background: 'var(--rover-glass)' }}
                        >
                          {children}
                        </code>
                      ),
                      pre: ({ children }) => (
                        <pre
                          className="my-2 p-2 rounded-md overflow-x-auto text-[11px] font-mono"
                          style={{ background: 'var(--rover-glass)' }}
                        >
                          {children}
                        </pre>
                      ),
                      a: ({ children, href }) => (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-rover-accent"
                        >
                          {children}
                        </a>
                      ),
                      h1: ({ children }) => (
                        <h3 className="text-[13px] font-semibold mt-2 mb-1">{children}</h3>
                      ),
                      h2: ({ children }) => (
                        <h3 className="text-[13px] font-semibold mt-2 mb-1">{children}</h3>
                      ),
                      h3: ({ children }) => (
                        <h4 className="text-[12px] font-semibold mt-2 mb-1">{children}</h4>
                      ),
                      hr: () => (
                        <hr
                          className="my-2"
                          style={{ borderColor: 'var(--rover-glass-border)' }}
                        />
                      ),
                      table: ({ children }) => (
                        <div className="overflow-x-auto my-2">
                          <table className="text-[11px] border-collapse">{children}</table>
                        </div>
                      ),
                      th: ({ children }) => (
                        <th
                          className="text-left px-2 py-1 font-semibold"
                          style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                        >
                          {children}
                        </th>
                      ),
                      td: ({ children }) => (
                        <td
                          className="px-2 py-1 align-top"
                          style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                        >
                          {children}
                        </td>
                      ),
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>
            </div>
          );
        })}

        {showWaitingDots && (
          <div className="flex justify-start">
            <div
              className="px-3.5 py-2 rounded-2xl flex items-center gap-1"
              style={{ background: 'var(--rover-surface)' }}
            >
              <Dot delay={0} />
              <Dot delay={150} />
              <Dot delay={300} />
            </div>
          </div>
        )}

        {error && (
          <div
            className="flex items-start gap-2 px-3 py-2 rounded-xl text-[12px]"
            style={{ background: 'rgba(255, 69, 58, 0.08)', color: '#ff453a' }}
          >
            <AlertCircle size={13} className="shrink-0 mt-0.5" />
            <span>{error.message}</span>
          </div>
        )}
      </div>

      {/* Input */}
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
            !sessionId
              ? 'Run a retrofit query first…'
              : isSending
                ? 'Rover is thinking…'
                : 'Ask Rover…'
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

function Dot({ delay }: { delay: number }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full animate-pulse"
      style={{ background: 'var(--rover-text-tertiary)', animationDelay: `${delay}ms` }}
    />
  );
}
