import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatContext, ChatMessage } from '../types/tutor';
import { askInstructor, buildLocalInstructorReply } from '../services/jitTutor';

export interface InstructorChatProps {
  /** Current problem, step, phase, tape, and mistakes. Passed with every question. */
  context: ChatContext;
  /** true = Gemini key is set on the server, false = local coach only, null = checking. */
  jitAvailable: boolean | null;
}

let messageSeq = 0;
function nextId(prefix: string): string {
  messageSeq += 1;
  return `${prefix}-${Date.now()}-${messageSeq}`;
}

const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'instructor',
  text: 'Ask me about this step. I will help with the rule, not just the answer.',
  source: 'local',
};

export function InstructorChat({ context, jitAvailable }: InstructorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, busy]);

  const send = async (raw: string) => {
    const question = raw.trim();
    if (!question || busy) return;
    setMessages((prev) => [...prev, { id: nextId('u'), role: 'user', text: question }]);
    setInput('');
    setBusy(true);
    try {
      // In Coach mode (no server key), skip the network call and use the local instructor.
      const reply =
        jitAvailable === false
          ? { reply: buildLocalInstructorReply(question, context), source: 'local' as const }
          : await askInstructor(question, context);
      setMessages((prev) => [...prev, { id: nextId('i'), role: 'instructor', text: reply.reply, source: reply.source }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('i'),
          role: 'instructor',
          text: 'I could not answer right now. Re-read the THINK card, then try the step once more.',
          source: 'local',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(input);
  };

  const statusLabel = jitAvailable === true ? 'AI tutor online' : jitAvailable === null ? 'Checking…' : 'Coach mode';

  return (
    <section className="chat" aria-label="Ask the Master Shipfitter">
      <header className="chat-head">
        <div className="chat-title">
          <span className="chat-avatar" aria-hidden="true">
            ⚓
          </span>
          <div>
            <h3 title="Knows this problem, the active step, your tape, and recent misses.">Ask the Master Shipfitter</h3>
          </div>
        </div>
        <span className={`chip ${jitAvailable === true ? 'chip-ok' : 'chip-muted'}`}>{statusLabel}</span>
      </header>

      <div className="chat-messages" ref={scrollRef} aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`chat-msg chat-msg-${message.role}`}>
            {message.role === 'instructor' && (
              <span className={`chat-src${message.source === 'ai' ? ' is-ai' : ''}`}>
                {message.source === 'ai' ? 'AI' : 'Coach'}
              </span>
            )}
            <p>{message.text}</p>
          </div>
        ))}
        {busy && (
          <div className="chat-msg chat-msg-instructor">
            <span className="chat-src">Coach</span>
            <p className="chat-typing">Thinking…</p>
          </div>
        )}
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <label htmlFor="chat-input" className="sr-only">
          Ask the Master Shipfitter a question about this step
        </label>
        <input
          id="chat-input"
          className="chat-input"
          type="text"
          value={input}
          maxLength={300}
          placeholder="Ask about this step…"
          autoComplete="off"
          onChange={(event) => setInput(event.target.value)}
        />
        <button type="submit" className="chat-send" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
