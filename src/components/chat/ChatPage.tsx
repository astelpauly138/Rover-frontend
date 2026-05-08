import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Bot, MessageSquarePlus, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  useChatMessages,
  useChatSend,
  useChatSessions,
  type ChatMessage,
} from '../../hooks/use-chat';
import { glassCardStyle } from '../../styles/glass';

export function ChatPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId } = useParams<{ sessionId: string }>();

  const sessionsQuery = useChatSessions();
  const messagesQuery = useChatMessages(sessionId ?? null);
  const { send, isSending, error, optimistic, liveTitle } = useChatSend({
    sessionId: sessionId ?? null,
  });

  const [input, setInput] = useState('');
  const threadRef = useRef<HTMLDivElement>(null);
  const autoSentRef = useRef(false);

  const persistedMessages = messagesQuery.data ?? [];
  // Prefer authoritative DB rows when available; otherwise fall back to the
  // local optimistic log (so the active turn always renders).
  const messages = useMemo<ChatMessage[]>(() => {
    if (persistedMessages.length >= optimistic.length) return persistedMessages;
    return [...persistedMessages, ...optimistic.slice(persistedMessages.length)];
  }, [persistedMessages, optimistic]);

  const sessions = sessionsQuery.data ?? [];
  const currentSession = sessions.find((s) => s.session_id === sessionId);
  const headerTitle =
    currentSession?.title ?? liveTitle ?? (sessionId ? null : 'New chat');

  // Auto-scroll to latest message
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [messages.length, isSending]);

  // If the user typed a question on the Home page and submitted, the Home
  // mini navigates here with `location.state.initialMessage`. Auto-send it
  // exactly once, then strip it from history so a refresh doesn't resend.
  useEffect(() => {
    const state = location.state as { initialMessage?: string } | null;
    const initial = state?.initialMessage?.trim();
    if (!initial || autoSentRef.current || sessionId || isSending) return;
    autoSentRef.current = true;
    window.history.replaceState({}, '');
    void (async () => {
      const result = await send(initial);
      if (result) navigate(`/chat/${result.session_id}`, { replace: true });
    })();
  }, [location.state, sessionId, isSending, send, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input;
    setInput('');
    const result = await send(text);
    // First message of a new session — backend assigned the UUID. Move into
    // its URL so subsequent sends include the session_id.
    if (result && !sessionId) {
      navigate(`/chat/${result.session_id}`, { replace: true });
    }
  };

  const handleNewChat = () => {
    navigate('/chat');
  };

  return (
    <div className="h-[calc(100vh-70px)] flex gap-3 px-3 py-3 overflow-hidden">
      {/* Sessions rail */}
      <aside
        className="w-[260px] shrink-0 rounded-2xl flex flex-col overflow-hidden"
        style={glassCardStyle}
      >
        <div
          className="px-3 py-3"
          style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
        >
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-full bg-rover-accent hover:bg-rover-accent-hover text-white text-[12px] font-medium transition-colors"
          >
            <MessageSquarePlus size={14} />
            New chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {sessionsQuery.isLoading && (
            <p
              className="text-[11px] text-center py-4"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Loading…
            </p>
          )}
          {!sessionsQuery.isLoading && sessions.length === 0 && (
            <p
              className="text-[11px] text-center py-4"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              No chats yet. Start a new one.
            </p>
          )}
          {sessions.map((s) => {
            const active = s.session_id === sessionId;
            return (
              <button
                key={s.session_id}
                onClick={() => navigate(`/chat/${s.session_id}`)}
                className="w-full text-left px-3 py-2 rounded-lg flex items-start gap-2 transition-colors mb-1"
                style={{
                  background: active ? 'var(--rover-surface)' : 'transparent',
                  color: 'var(--rover-text)',
                }}
              >
                <MessageSquare
                  size={12}
                  className="mt-0.5 shrink-0"
                  style={{ color: 'var(--rover-text-tertiary)' }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] truncate">{s.title}</p>
                  <p
                    className="text-[10px] mt-0.5"
                    style={{ color: 'var(--rover-text-tertiary)' }}
                  >
                    {formatRelativeDate(s.last_at)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Thread */}
      <section
        className="flex-1 rounded-2xl flex flex-col overflow-hidden min-w-0"
        style={glassCardStyle}
      >
        <header
          className="px-4 py-3 flex items-center gap-2"
          style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
        >
          <div className="w-6 h-6 rounded-full bg-[rgba(255,107,53,0.12)] flex items-center justify-center">
            <Bot size={12} className="text-rover-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <h1
              className="text-[13px] font-semibold truncate"
              style={{ color: 'var(--rover-text)' }}
            >
              {headerTitle ?? 'Ask Rover'}
            </h1>
            {headerTitle && headerTitle !== 'Ask Rover' && (
              <p
                className="text-[10px]"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                Ask Rover
              </p>
            )}
          </div>
          {sessionId && (
            <span
              className="text-[10px] font-mono shrink-0"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              {sessionId.slice(0, 8)}
            </span>
          )}
        </header>

        <div ref={threadRef} className="flex-1 overflow-y-auto px-6 py-6">
          {!sessionId && messages.length === 0 && !isSending && <NewChatHero />}
          {sessionId && messages.length === 0 && !messagesQuery.isLoading && !isSending && (
            <p
              className="text-[12px] text-center py-12"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Send a message to start the conversation.
            </p>
          )}
          {messagesQuery.isLoading && (
            <p
              className="text-[12px] text-center py-12"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Loading messages…
            </p>
          )}
          <div className="space-y-4 max-w-3xl mx-auto">
            {messages.map((m, i) => (
              <MessageBubble key={m.id ?? `pending-${i}`} message={m} />
            ))}
            {isSending && <TypingIndicator />}
          </div>
        </div>

        <footer
          className="px-4 py-3"
          style={{ borderTop: '1px solid var(--rover-glass-border)' }}
        >
          {error && (
            <p
              className="text-[11px] mb-2 text-center"
              style={{ color: '#ff453a' }}
            >
              {error.message}
            </p>
          )}
          <form
            onSubmit={handleSubmit}
            className="flex gap-2 max-w-3xl mx-auto"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isSending}
              placeholder={
                isSending
                  ? 'Rover is thinking…'
                  : sessionId
                    ? 'Ask anything about parts, vendors, retrofits…'
                    : 'Type your first message — Rover will name this chat'
              }
              className="flex-1 px-4 py-2.5 rounded-full text-[13px] focus:outline-none disabled:opacity-60"
              style={{
                background: 'var(--rover-surface)',
                color: 'var(--rover-text)',
              }}
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="w-9 h-9 bg-rover-accent hover:bg-rover-accent-hover rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowRight size={14} className="text-white" />
            </button>
          </form>
        </footer>
      </section>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
          isUser ? 'whitespace-pre-wrap' : 'chat-md'
        }`}
        style={
          isUser
            ? { background: 'var(--rover-accent)', color: 'white' }
            : { background: 'var(--rover-surface)', color: 'var(--rover-text)' }
        }
      >
        {isUser ? (
          message.content
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
              ul: ({ children }) => (
                <ul className="list-disc pl-5 my-1.5 space-y-0.5">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal pl-5 my-1.5 space-y-0.5">{children}</ol>
              ),
              li: ({ children }) => <li className="leading-snug">{children}</li>,
              strong: ({ children }) => (
                <strong className="font-semibold" style={{ color: 'var(--rover-text)' }}>
                  {children}
                </strong>
              ),
              em: ({ children }) => <em className="italic">{children}</em>,
              code: ({ children }) => (
                <code
                  className="px-1 py-0.5 rounded text-[12px] font-mono"
                  style={{ background: 'var(--rover-glass)' }}
                >
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre
                  className="my-2 p-2 rounded-md overflow-x-auto text-[12px] font-mono"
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
              h1: ({ children }) => <h3 className="text-[14px] font-semibold mt-2 mb-1">{children}</h3>,
              h2: ({ children }) => <h3 className="text-[14px] font-semibold mt-2 mb-1">{children}</h3>,
              h3: ({ children }) => <h3 className="text-[13px] font-semibold mt-2 mb-1">{children}</h3>,
              hr: () => (
                <hr
                  className="my-2"
                  style={{ borderColor: 'var(--rover-glass-border)' }}
                />
              ),
              table: ({ children }) => (
                <div className="overflow-x-auto my-2">
                  <table className="text-[12px] border-collapse">{children}</table>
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
                  className="px-2 py-1"
                  style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
                >
                  {children}
                </td>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div
        className="px-4 py-2.5 rounded-2xl flex items-center gap-1"
        style={{ background: 'var(--rover-surface)' }}
      >
        <Dot delay={0} />
        <Dot delay={150} />
        <Dot delay={300} />
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <span
      className="w-1.5 h-1.5 rounded-full animate-pulse"
      style={{
        background: 'var(--rover-text-tertiary)',
        animationDelay: `${delay}ms`,
      }}
    />
  );
}

function NewChatHero() {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-12 h-12 mx-auto rounded-full bg-[rgba(255,107,53,0.12)] flex items-center justify-center mb-3">
          <Bot size={20} className="text-rover-accent" />
        </div>
        <h2
          className="text-[16px] font-semibold mb-1"
          style={{ color: 'var(--rover-text)' }}
        >
          Start a new chat
        </h2>
        <p
          className="text-[12px]"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          Ask anything about parts, vendors, or retrofits. Rover will name the
          conversation for you and remember it in your history.
        </p>
      </div>
    </div>
  );
}

function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return d.toLocaleDateString();
}
