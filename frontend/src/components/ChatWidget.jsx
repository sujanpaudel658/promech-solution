import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MessageCircle, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useLiveUpdates from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { chatService } from '../services';
import { Spinner } from './ui';

function formatTime(value) {
  try {
    return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

/** Floating live chat for signed-in customers. Guests are invited to sign in. */
export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const isCustomer = user?.role === 'customer';
  const isGuest = !user;

  const scrollBottom = () => {
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));
  };

  const load = useCallback(async () => {
    if (!isCustomer) return;
    setLoading(true);
    try {
      const res = await chatService.mine();
      setMessages(res.messages || []);
      setUnread(res.conversation?.unreadByCustomer || 0);
      scrollBottom();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useEffect(() => {
    if (open && isCustomer) {
      load().then(() => chatService.markMineRead().then(() => setUnread(0)).catch(() => {}));
    }
  }, [open, isCustomer, load]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    chatService.unread().then((r) => setUnread(r.unread || 0)).catch(() => {});
  }, [isCustomer]);

  useLiveUpdates(['chat:message', 'chat:read'], async (event) => {
    if (!isCustomer) return;
    if (event === 'chat:read') {
      const r = await chatService.unread().catch(() => null);
      if (r) setUnread(r.unread || 0);
      return;
    }
    if (open) {
      await load();
      await chatService.markMineRead().catch(() => {});
      setUnread(0);
    } else {
      const r = await chatService.unread().catch(() => null);
      if (r) setUnread(r.unread || 0);
    }
  });

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const res = await chatService.send({ body });
      setMessages((prev) => [...prev, res.message]);
      setText('');
      scrollBottom();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (user?.role === 'admin') return null;

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <div className="flex h-[min(32rem,70vh)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-[0_20px_50px_rgba(20,20,22,0.18)] animate-fade-up">
          <div className="flex items-center justify-between bg-ink-900 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Chat with ProMech</p>
              <p className="text-xs text-ink-300">We usually reply quickly</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10" aria-label="Close chat">
              <X size={18} />
            </button>
          </div>

          {isGuest ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
              <MessageCircle className="text-accent-500" size={36} />
              <p className="text-sm text-ink-600">Sign in to chat live with our team about products, orders or support.</p>
              <div className="flex w-full gap-2">
                <Link to="/login" className="btn-outline flex-1" onClick={() => setOpen(false)}>Sign in</Link>
                <Link to="/register" className="btn-primary flex-1" onClick={() => setOpen(false)}>Register</Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto bg-surface px-3 py-4 scrollbar-thin">
                {loading && (
                  <div className="flex justify-center py-8 text-ink-400"><Spinner size={22} /></div>
                )}
                {!loading && messages.length === 0 && (
                  <p className="px-2 py-8 text-center text-sm text-ink-500">Say hello — ask about a product, order or store visit.</p>
                )}
                {messages.map((m) => {
                  const mine = m.senderRole === 'customer';
                  return (
                    <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${mine ? 'rounded-br-md bg-accent-500 text-white' : 'rounded-bl-md bg-white text-ink-800 border border-ink-100'}`}>
                        {!mine && <p className="mb-1 text-[11px] font-semibold text-accent-600">ProMech Support</p>}
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? 'text-white/75' : 'text-ink-400'}`}>{formatTime(m.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-ink-100 bg-white p-3">
                <input
                  className="input flex-1 !py-2.5"
                  placeholder="Type a message…"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={2000}
                  aria-label="Chat message"
                />
                <button type="submit" className="btn-primary !px-3" disabled={sending || !text.trim()} aria-label="Send">
                  {sending ? <Spinner size={16} /> : <Send size={16} />}
                </button>
              </form>
            </>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative grid h-14 w-14 place-items-center rounded-2xl bg-accent-500 text-white shadow-lg shadow-accent-500/30 transition hover:bg-accent-600"
        aria-label={open ? 'Close live chat' : 'Open live chat'}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-md bg-ink-900 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </div>
  );
}
