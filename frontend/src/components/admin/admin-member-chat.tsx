'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageSquare, Trash2 } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

interface ChatCategory {
  category: string;
  labelEn: string;
  labelBn: string | null;
}

interface ChatMessage {
  id: string;
  category: string;
  body: string;
  createdAt: string;
  user: { name: string };
}

export function AdminMemberChat() {
  const [categories, setCategories] = useState<ChatCategory[]>([]);
  const [category, setCategory] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = category ? `?category=${encodeURIComponent(category)}` : '';
      const [availableCategories, chatMessages] = await Promise.all([
        adminFetch<ChatCategory[]>('/admin/member-chat/categories'),
        adminFetch<ChatMessage[]>(`/admin/member-chat/messages${params}`),
      ]);
      setCategories(availableCategories);
      setMessages(chatMessages);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load member chat.');
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (message: ChatMessage) => {
    if (!window.confirm('Delete this message? This cannot be undone.')) return;
    setBusyId(message.id);
    setError('');
    try {
      await adminFetch(`/admin/member-chat/messages/${encodeURIComponent(message.id)}`, {
        method: 'DELETE',
      });
      setMessages((current) => current.filter((item) => item.id !== message.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete the message.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Member category chat</h1>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Review messages in each approved-member room and remove inappropriate content.
          </p>
        </div>
        <label className="text-xs font-semibold">
          Category
          <StyledSelect
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="ml-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-sm"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.category} value={item.category}>{item.labelEn}</option>
            ))}
          </StyledSelect>
        </label>
      </header>

      {error ? <p role="alert" className="mb-3 rounded-xl bg-[var(--color-crimson-light)] p-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}
      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl bg-white p-12"><Loader2 size={16} className="animate-spin" /> Loading messages…</div>
      ) : messages.length ? (
        <div className="space-y-3">
          {messages.map((message) => (
            <article key={message.id} className="rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MessageSquare size={15} className="text-[var(--color-primary)]" />
                  <span className="font-bold">{message.user.name}</span>
                  <span className="rounded-full bg-[var(--color-mist)] px-2.5 py-1 text-xs font-semibold">{message.category}</span>
                </div>
                <div className="flex items-center gap-3">
                  <time className="text-xs text-[var(--color-ink-muted)]" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                  <button
                    type="button"
                    onClick={() => void remove(message)}
                    disabled={busyId === message.id}
                    className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] disabled:opacity-50"
                    aria-label="Delete message"
                  >
                    {busyId === message.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm">{message.body}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-black/5 bg-white p-12 text-center text-sm text-[var(--color-ink-muted)]">
          No messages in this category yet.
        </p>
      )}
    </div>
  );
}
