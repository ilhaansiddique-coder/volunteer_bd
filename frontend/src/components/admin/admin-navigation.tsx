'use client';
import { StyledSelect } from '@/components/ui/styled-select';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, LayoutTemplate, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import type { NavigationMenuItem, NavigationPage } from '@/types';

interface NavigationRecord extends Omit<NavigationMenuItem, 'page'> {
  page: NavigationPage | null;
}

interface NavigationForm {
  labelEn: string;
  labelBn: string;
  descriptionEn: string;
  descriptionBn: string;
  slug: string;
  href: string;
  parentId: string;
  order: number;
  enabled: boolean;
  bodyEn: string;
  bodyBn: string;
}

const EMPTY: NavigationForm = {
  labelEn: '',
  labelBn: '',
  descriptionEn: '',
  descriptionBn: '',
  slug: '',
  href: '',
  parentId: '',
  order: 0,
  enabled: true,
  bodyEn: '',
  bodyBn: '',
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function availableSlug(value: string, items: NavigationRecord[]) {
  const base = slugify(value);
  if (!base) return '';
  const used = new Set(items.map((item) => item.page?.slug).filter(Boolean));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix++;
  return `${base}-${suffix}`;
}

function orderItems(items: NavigationRecord[]) {
  return [...items].sort((a, b) => a.order - b.order || a.labelEn.localeCompare(b.labelEn));
}

export function AdminNavigation() {
  const [items, setItems] = useState<NavigationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<NavigationForm | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await adminFetch<NavigationRecord[]>('/admin/navigation'));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const childrenByParent = useMemo(() => {
    const groups = new Map<string | null, NavigationRecord[]>();
    for (const item of items) {
      const key = item.parentId || null;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    for (const [key, children] of groups) groups.set(key, orderItems(children));
    return groups;
  }, [items]);

  const descendants = useMemo(() => {
    const result = new Map<string, Set<string>>();
    const visit = (item: NavigationRecord): Set<string> => {
      const ids = new Set<string>();
      for (const child of childrenByParent.get(item.id) ?? []) {
        ids.add(child.id);
        for (const id of visit(child)) ids.add(id);
      }
      result.set(item.id, ids);
      return ids;
    };
    for (const item of childrenByParent.get(null) ?? []) visit(item);
    return result;
  }, [childrenByParent]);
  const editingIsGroup = Boolean(
    editId && (childrenByParent.get(editId)?.length ?? 0) > 0,
  );

  const startCreate = (parentId = '') => {
    const siblings = childrenByParent.get(parentId || null) ?? [];
    setEditing({ ...EMPTY, parentId, order: siblings.length });
    setEditId(null);
    setSlugTouched(false);
    setError('');
    setNotice('');
  };

  const startEdit = (item: NavigationRecord) => {
    setEditing({
      labelEn: item.labelEn,
      labelBn: item.labelBn ?? '',
      descriptionEn: item.descriptionEn ?? '',
      descriptionBn: item.descriptionBn ?? '',
      slug: item.page?.slug ?? '',
      href: item.href ?? '',
      parentId: item.parentId ?? '',
      order: item.order,
      enabled: item.enabled,
      bodyEn: item.page?.bodyEn ?? '',
      bodyBn: item.page?.bodyBn ?? '',
    });
    setEditId(item.id);
    setSlugTouched(true);
    setError('');
    setNotice('');
  };

  const updateForm = <K extends keyof NavigationForm>(key: K, value: NavigationForm[K]) => {
    setEditing((current) => (current ? { ...current, [key]: value } : current));
  };

  const save = async () => {
    if (!editing) return;
    const labelEnKey = editing.labelEn.trim().toLowerCase();
    const labelBnKey = editing.labelBn.trim().toLowerCase();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = {
      ...editing,
      parentId: editing.parentId || null,
      href: editing.href.trim() || null,
      labelBn: editing.labelBn.trim() || null,
      descriptionEn: editing.descriptionEn.trim() || null,
      descriptionBn: editing.descriptionBn.trim() || null,
      slug: editId || slugTouched ? editing.slug.trim() || undefined : undefined,
      bodyEn: editing.bodyEn,
      bodyBn: editing.bodyBn,
    };
    try {
      const currentItems = await adminFetch<NavigationRecord[]>('/admin/navigation');
      setItems(currentItems);
      const duplicateEnglish = currentItems.find(
        (item) =>
          item.id !== editId && item.labelEn.trim().toLowerCase() === labelEnKey,
      );
      if (duplicateEnglish) {
        setError(
          `English label "${editing.labelEn.trim()}" is already used by "${duplicateEnglish.labelEn}".`,
        );
        return;
      }
      const duplicateBengali = labelBnKey
        ? currentItems.find(
            (item) =>
              item.id !== editId && item.labelBn?.trim().toLowerCase() === labelBnKey,
          )
        : undefined;
      if (duplicateBengali) {
        setError(
          `Bengali label "${editing.labelBn.trim()}" is already used by "${duplicateBengali.labelEn}".`,
        );
        return;
      }
      await adminFetch(`/admin/navigation${editId ? `/${editId}` : ''}`, {
        method: editId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setEditing(null);
      setEditId(null);
      const isGroup = Boolean(editId && currentItems.some((item) => item.parentId === editId));
      setNotice(
        editId
          ? isGroup
            ? 'Menu group updated. Its page remains hidden while it has submenu items.'
            : 'Menu and page updated.'
          : 'Menu and its page created.',
      );
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: NavigationRecord) => {
    if (
      !window.confirm(
        `Delete "${item.labelEn}" and all nested menus/pages under it? This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/navigation/${item.id}`, { method: 'DELETE' });
      setNotice(`Deleted "${item.labelEn}" and its nested pages.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const renderRows = (parentId: string | null, depth = 0): React.ReactNode =>
    (childrenByParent.get(parentId) ?? []).map((item) => {
      const isGroup = (childrenByParent.get(item.id)?.length ?? 0) > 0;
      const pageHref = item.page ? `/pages/${item.page.slug}` : null;
      const destination = isGroup ? null : item.href || pageHref;
      return (
        <div key={item.id}>
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-4 py-3 last:border-0"
            style={{ marginLeft: depth ? `${depth * 20}px` : undefined }}
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[var(--color-ink)]">
                {depth ? `${'— '.repeat(depth)}` : ''}
                {item.labelEn}
                {!item.enabled ? (
                  <span className="ml-2 rounded-full bg-[var(--color-mist)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-ink-muted)]">
                    Hidden
                  </span>
                ) : null}
              </p>
              {item.labelBn ? (
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">{item.labelBn}</p>
              ) : null}
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                {item.descriptionEn || 'English description missing'}
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {item.descriptionBn || 'বাংলা বর্ণনা নেই'}
              </p>
              <p className="mt-1 truncate font-mono text-[11px] text-[var(--color-royal)]">
                {isGroup ? 'Dropdown group — no overview page' : destination || 'No page assigned'}
                {!isGroup && item.href && pageHref ? ` · page: ${pageHref}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {!isGroup && pageHref ? (
                <a
                  href={`${BASE_PATH}/admin/navigation/${item.id}`}
                  title="Design page layout"
                  className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
                >
                  <LayoutTemplate size={15} />
                </a>
              ) : null}
              {!isGroup && pageHref ? (
                <a
                  href={`${BASE_PATH}${pageHref}`}
                  target="_blank"
                  rel="noreferrer"
                  title="View generated page"
                  className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
                >
                  <ExternalLink size={15} />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => startCreate(item.id)}
                title="Add submenu"
                className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-primary)]"
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                onClick={() => startEdit(item)}
                title="Edit menu and page"
                className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)] hover:text-[var(--color-royal)]"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                onClick={() => remove(item)}
                disabled={busyId === item.id}
                title="Delete menu and nested pages"
                className="rounded-lg bg-[var(--color-crimson-light)] p-2 text-[var(--color-crimson)] hover:bg-[var(--color-crimson)] hover:text-white disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
          {renderRows(item.id, depth + 1)}
        </div>
      );
    });

  const parentOptions = useMemo(() => {
    const build = (parentId: string | null, depth = 0): Array<{ item: NavigationRecord; depth: number }> =>
      (childrenByParent.get(parentId) ?? []).flatMap((item) => [
        { item, depth },
        ...build(item.id, depth + 1),
      ]);
    return build(null);
  }, [childrenByParent]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Navigation Menus</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-ink-soft)]">
            Create and nest menus without code. Menus with submenu items are dropdown groups with no overview page; leaf menus publish bilingual pages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => startCreate()}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-dark)]"
        >
          <Plus size={16} /> New main menu
        </button>
      </div>

      {notice ? (
        <p className="mt-3 text-sm font-semibold text-[var(--color-primary-dark)]">{notice}</p>
      ) : null}
      {error ? <p className="mt-3 text-sm text-[var(--color-crimson)]">{error}</p> : null}

      {loading ? (
        <div className="mt-6 flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading menus…
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          {items.length ? (
            renderRows(null)
          ) : (
            <p className="px-5 py-12 text-center text-sm text-[var(--color-ink-muted)]">
              No menus yet. Create a main menu to start.
            </p>
          )}
        </div>
      )}

      {editing ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {editingIsGroup ? 'Edit menu group' : editId ? 'Edit menu and page' : 'Create menu and page'}
                </h2>
                <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                  {editingIsGroup
                    ? 'This menu has submenu items. Its existing page is kept in storage but hidden; only the submenu pages are public.'
                    : `This menu page is available at /pages/${editing.slug || 'your-menu-slug'}. Adding submenu items turns it into a group and hides its page.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="rounded-lg bg-[var(--color-mist)] p-2 text-[var(--color-ink-soft)]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-5 max-h-[72vh] space-y-4 overflow-y-auto pr-1">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Menu title (English)
                  <input
                    value={editing.labelEn}
                    onChange={(e) => {
                      const labelEn = e.target.value;
                      setEditing((current) =>
                        current
                          ? {
                              ...current,
                              labelEn,
                              slug: slugTouched ? current.slug : availableSlug(labelEn, items),
                            }
                          : current,
                      );
                    }}
                    maxLength={120}
                    required
                    className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Menu title (Bangla)
                  <input
                    value={editing.labelBn}
                    onChange={(e) => updateForm('labelBn', e.target.value)}
                    maxLength={120}
                    className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                  />
                </label>
                {!editingIsGroup ? (
                  <label className="block text-sm font-semibold">
                    Page URL slug
                    <input
                      value={editing.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        updateForm('slug', slugify(e.target.value));
                      }}
                      maxLength={120}
                      required
                      className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                    />
                  </label>
                ) : null}
                <label className="block text-sm font-semibold">
                  Parent menu
                  <StyledSelect
                    value={editing.parentId}
                    onChange={(e) => updateForm('parentId', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 font-normal"
                  >
                    <option value="">None — main menu</option>
                    {parentOptions
                      .filter(
                        ({ item }) =>
                          item.id !== editId && !descendants.get(editId ?? '')?.has(item.id),
                      )
                      .map(({ item, depth }) => (
                        <option key={item.id} value={item.id}>
                          {'— '.repeat(depth)}
                          {item.labelEn}
                        </option>
                      ))}
                  </StyledSelect>
                </label>
                {!editingIsGroup ? (
                  <label className="block text-sm font-semibold">
                    Existing route (optional)
                    <input
                      value={editing.href}
                      onChange={(e) => updateForm('href', e.target.value)}
                      placeholder="Leave blank to use the generated page"
                      maxLength={500}
                      className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                    />
                  </label>
                ) : null}
                <label className="block text-sm font-semibold">
                  Order
                  <input
                    type="number"
                    min={0}
                    value={editing.order}
                    onChange={(e) => updateForm('order', Number(e.target.value) || 0)}
                    className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-sm font-semibold sm:col-span-2">
                  Description (English)
                  <input
                    value={editing.descriptionEn}
                    onChange={(e) => updateForm('descriptionEn', e.target.value)}
                    maxLength={240}
                    className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-sm font-semibold sm:col-span-2">
                  Description (Bangla)
                  <input
                    value={editing.descriptionBn}
                    onChange={(e) => updateForm('descriptionBn', e.target.value)}
                    maxLength={240}
                    className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={editing.enabled}
                    onChange={(e) => updateForm('enabled', e.target.checked)}
                    className="h-4 w-4 accent-[var(--color-primary)]"
                  />
                  Show this menu publicly (only leaf menus publish a page)
                </label>
              </div>

              {editingIsGroup ? null : (
                <div className="border-t border-black/5 pt-4">
                  <h3 className="font-bold">Generated page content</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">
                      Page body (English)
                      <textarea
                        value={editing.bodyEn}
                        onChange={(e) => updateForm('bodyEn', e.target.value)}
                        rows={7}
                        maxLength={100_000}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      Page body (Bangla)
                      <textarea
                        value={editing.bodyBn}
                        onChange={(e) => updateForm('bodyBn', e.target.value)}
                        rows={7}
                        maxLength={100_000}
                        className="mt-1.5 w-full rounded-xl border border-black/10 px-3 py-2.5 font-normal"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-black/5 pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-black/10 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || !editing.labelEn.trim() || (!editingIsGroup && !editing.slug.trim())}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : null}
                {saving ? 'Saving…' : editId ? 'Save changes' : 'Create menu and page'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
