import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageCircle, Send } from 'lucide-react';
import useDocumentTitle from '../hooks/useDocumentTitle';
import useLiveUpdates from '../hooks/useLiveUpdates';
import { getErrorMessage } from '../services/api';
import { chatService } from '../services';
import { EmptyState, PageLoader, Spinner } from '../components/ui';

function formatWhen(value) {
  if (!value) return '';
  const d = new Date(value);
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Chat() {
  useDocumentTitle('Live chat');
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [text, setText] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const loadList = useCallback(async (silent = false) => {
    if (!silent) setLoadingList(true);
    try {
      const res = await chatService.listConversations();
      setConversations(res.conversations || []);
    } catch (err) {
      if (!silent) toast.error(getErrorMessage(err));
    } finally {
      setLoadingList(false);
    }
  }, []);

  const openThread = useCallback(async (id) => {
    if (!id) return;
    setActiveId(id);
    setLoadingThread(true);
    try {
      const res = await chatService.getConversation(id);
      setMessages(res.messages || []);
      setCustomer(res.conversation?.customer || null);
      await chatService.markConversationRead(id);
      setConversations((prev) => prev.map((c) => (c._id === id ? { ...c, unreadByAdmin: 0 } : c)));
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingThread(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useLiveUpdates(['chat:message', 'chat:read'], async () => {
    await loadList(true);
    if (activeId) await openThread(activeId);
  });

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || !activeId || sending) return;
    setSending(true);
    try {
      const res = await chatService.send({ body, conversationId: activeId });
      setMessages((prev) => [...prev, res.message]);
      setText('');
      await loadList(true);
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (loadingList && conversations.length === 0) return <PageLoader label="Loading chats…" />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Live chat</h1>
        <p className="mt-1 text-sm text-ink-500">Talk with customers in real time about products, orders and support.</p>
      </div>

      <div className="grid min-h-[70vh] overflow-hidden rounded-2xl border border-ink-200 bg-white lg:grid-cols-[20rem_1fr]">
        <aside className="border-b border-ink-100 lg:border-r lg:border-b-0">
          <div className="border-b border-ink-100 px-4 py-3 text-xs font-semibold tracking-wide text-ink-500 uppercase">Conversations</div>
          <div className="max-h-[40vh] overflow-y-auto lg:max-h-[calc(70vh-3rem)] scrollbar-thin">
            {conversations.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-ink-500">No customer chats yet.</p>
            ) : (
              conversations.map((c) => {
                const active = c._id === activeId;
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => openThread(c._id)}
                    className={`flex w-full flex-col gap-1 border-b border-ink-50 px-4 py-3 text-left transition ${active ? 'bg-accent-50' : 'hover:bg-ink-50'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink-900">{c.customer?.name || 'Customer'}</span>
                      {c.unreadByAdmin > 0 && (
                        <span className="grid h-5 min-w-5 place-items-center rounded-md bg-accent-500 px-1 text-[10px] font-bold text-white">
                          {c.unreadByAdmin}
                        </span>
                      )}
                    </div>
                    <span className="truncate text-xs text-ink-500">{c.lastMessage || 'No messages yet'}</span>
                    <span className="text-[10px] text-ink-400">{formatWhen(c.lastMessageAt)}</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="flex min-h-[28rem] flex-col">
          {!activeId ? (
            <EmptyState
              icon={MessageCircle}
              title="Select a conversation"
              message="Choose a customer on the left to read and reply in real time."
            />
          ) : (
            <>
              <div className="border-b border-ink-100 px-4 py-3">
                <p className="font-semibold text-ink-900">{customer?.name || 'Customer'}</p>
                <p className="text-xs text-ink-500">{customer?.email}</p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-surface px-4 py-4 scrollbar-thin">
                {loadingThread ? (
                  <div className="flex justify-center py-12"><Spinner /></div>
                ) : (
                  messages.map((m) => {
                    const mine = m.senderRole === 'admin';
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${mine ? 'rounded-br-md bg-ink-900 text-white' : 'rounded-bl-md border border-ink-100 bg-white text-ink-800'}`}>
                          <p className="mb-1 text-[11px] font-semibold opacity-70">{mine ? 'You' : m.senderName || 'Customer'}</p>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <p className={`mt-1 text-[10px] ${mine ? 'text-white/60' : 'text-ink-400'}`}>{formatWhen(m.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={send} className="flex gap-2 border-t border-ink-100 p-3">
                <input
                  className="input flex-1"
                  placeholder="Reply to customer…"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={2000}
                />
                <button type="submit" className="btn-primary" disabled={sending || !text.trim()}>
                  {sending ? <Spinner size={16} /> : <Send size={16} />} Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
