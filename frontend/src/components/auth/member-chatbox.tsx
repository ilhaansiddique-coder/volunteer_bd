'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageCircle, Pencil, Send, Trash2, X } from 'lucide-react';
import { authHeaders } from '@/lib/session';
import { clientApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface ChatCategory {
  category: string;
  categoryLabelEn: string | null;
  categoryLabelBn: string | null;
}

interface ChatMessage {
  id: string;
  body: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: { name: string };
}

export function MemberChatbox({ userId }: { userId: string }) {
  const { lang } = useI18n();
  const bn = lang === 'bn';
  const [categories, setCategories] = useState<ChatCategory[]>([]);
  const [category, setCategory] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadMessages = useCallback(async (selectedCategory: string) => {
    if (!selectedCategory) return;
    try {
      const result = await clientApi<ChatMessage[]>(
        `/members/chat/${encodeURIComponent(selectedCategory)}/messages`,
        { headers: authHeaders() },
      );
      setMessages(result);
      setError('');
    } catch (reason) {
      setMessages([]);
      setError(reason instanceof Error ? reason.message : bn ? 'বার্তা লোড করা যায়নি।' : 'Could not load messages.');
    } finally {
      setLoading(false);
    }
  }, [bn]);

  useEffect(() => {
    let active = true;
    clientApi<ChatCategory[]>('/members/chat/categories', { headers: authHeaders() })
      .then((result) => {
        if (!active) return;
        setCategories(result);
        setCategory((current) => current || result[0]?.category || '');
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : bn ? 'চ্যাট লোড করা যায়নি।' : 'Could not load chat.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [bn]);

  useEffect(() => {
    if (!category) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setMessages([]);
    void loadMessages(category);
    const timer = window.setInterval(() => void loadMessages(category), 12_000);
    return () => window.clearInterval(timer);
  }, [category, loadMessages]);

  const sendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !category) return;
    setSending(true);
    setError('');
    try {
      await clientApi(`/members/chat/${encodeURIComponent(category)}/messages`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ body }),
      });
      setDraft('');
      await loadMessages(category);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : bn ? 'বার্তা পাঠানো যায়নি।' : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const saveEdit = async (id: string) => {
    setSending(true);
    setError('');
    try {
      await clientApi(`/members/chat/messages/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ body: editText }),
      });
      setEditingId(null);
      await loadMessages(category);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : bn ? 'বার্তা আপডেট করা যায়নি।' : 'Could not update message.');
    } finally {
      setSending(false);
    }
  };

  const removeMessage = async (id: string) => {
    if (!window.confirm(bn ? 'এই বার্তাটি মুছে ফেলবেন?' : 'Delete this message?')) return;
    setError('');
    try {
      await clientApi(`/members/chat/messages/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      await loadMessages(category);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : bn ? 'বার্তা মুছে ফেলা যায়নি।' : 'Could not delete message.');
    }
  };

  if (!categories.length && !loading && !error) return null;

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-[var(--color-primary-lighter)] p-2 text-[var(--color-primary)]">
          <MessageCircle size={20} />
        </span>
        <div>
          <h2 className="text-lg font-bold">{bn ? 'সদস্য ক্যাটাগরি চ্যাট' : 'Member category chat'}</h2>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            {bn
              ? 'অনুমোদিত সদস্যরা নিজেদের ক্যাটাগরির চ্যাট দেখতে ও বার্তা দিতে পারবেন।'
              : 'Approved members can read and post in their own category rooms. Messages refresh automatically.'}
          </p>
        </div>
      </div>

      {categories.length ? (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item.category}
                type="button"
                onClick={() => setCategory(item.category)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  category === item.category
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'bg-[var(--color-mist)] text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]'
                }`}
              >
                {bn ? item.categoryLabelBn || item.category : item.categoryLabelEn || item.category}
              </button>
            ))}
          </div>

          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border border-black/5 bg-[var(--color-mist)] p-3">
            {loading ? (
              <p className="flex items-center gap-2 p-4 text-sm text-[var(--color-ink-soft)]">
                <Loader2 size={15} className="animate-spin" /> {bn ? 'লোড হচ্ছে…' : 'Loading messages…'}
              </p>
            ) : messages.length ? messages.map((message) => (
              <article key={message.id} className="rounded-xl border border-black/5 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold">{message.user.name}</p>
                  <time className="text-[10px] text-[var(--color-ink-muted)]" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </div>
                {editingId === message.id ? (
                  <div className="mt-2 flex gap-2">
                    <textarea
                      value={editText}
                      onChange={(event) => setEditText(event.target.value)}
                      maxLength={2000}
                      rows={2}
                      className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm"
                    />
                    <div className="flex flex-col gap-1">
                      <button type="button" onClick={() => void saveEdit(message.id)} disabled={sending} className="rounded-lg bg-[var(--color-primary)] p-2 text-white disabled:opacity-50" aria-label="Save edit">
                        <Send size={14} />
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} className="rounded-lg bg-[var(--color-mist)] p-2" aria-label="Cancel edit">
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm">{message.body}</p>
                )}
                {message.userId === userId ? (
                  <div className="mt-2 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(message.id);
                        setEditText(message.body);
                      }}
                      className="rounded-md p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-mist)] hover:text-[var(--color-royal)]"
                      aria-label="Edit message"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeMessage(message.id)}
                      className="rounded-md p-1.5 text-[var(--color-ink-muted)] hover:bg-[var(--color-crimson-light)] hover:text-[var(--color-crimson)]"
                      aria-label="Delete message"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ) : null}
              </article>
            )) : (
              <p className="p-5 text-center text-sm text-[var(--color-ink-muted)]">
                {bn ? 'এখনও কোনো বার্তা নেই।' : 'No messages yet.'}
              </p>
            )}
          </div>
          <form onSubmit={sendMessage} className="mt-3 flex gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              required
              placeholder={bn ? 'বার্তা লিখুন…' : 'Write a message…'}
              className="min-w-0 flex-1 rounded-xl border border-black/10 px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            />
            <button type="submit" disabled={sending || !draft.trim()} className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              <Send size={15} /> {bn ? 'পাঠান' : 'Send'}
            </button>
          </form>
        </>
      ) : loading ? (
        <p className="mt-4 text-sm text-[var(--color-ink-muted)]">{bn ? 'ক্যাটাগরি লোড হচ্ছে…' : 'Loading categories…'}</p>
      ) : (
        <p className="mt-4 text-sm text-[var(--color-ink-muted)]">
          {bn ? 'চ্যাটে অংশ নিতে অনুমোদিত সদস্যপদ প্রয়োজন।' : 'An approved membership is required to join category chat.'}
        </p>
      )}
      {error ? <p role="alert" className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}
    </section>
  );
}
