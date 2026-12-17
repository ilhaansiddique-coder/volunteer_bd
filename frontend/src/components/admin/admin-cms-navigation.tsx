"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  FileText,
  FolderTree,
  LayoutTemplate,
  Loader2,
  Plus,
  Search,
  Settings2,
} from "lucide-react";
import { adminFetch } from "@/lib/admin-api";
import type { NavigationMenuItem, NavigationPage } from "@/types";

type NavigationRecord = Omit<NavigationMenuItem, "page" | "children"> & {
  page: NavigationPage | null;
};

interface NavigationNode {
  item: NavigationRecord;
  children: NavigationNode[];
}

function ordered(items: NavigationRecord[]) {
  return [...items].sort(
    (a, b) => a.order - b.order || a.labelEn.localeCompare(b.labelEn),
  );
}

export function AdminCmsNavigation() {
  const [items, setItems] = useState<NavigationRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setItems(await adminFetch<NavigationRecord[]>("/admin/navigation"));
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not load navigation pages.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tree = useMemo(() => {
    const groups = new Map<string | null, NavigationRecord[]>();
    for (const item of items) {
      const parentId = item.parentId || null;
      groups.set(parentId, [...(groups.get(parentId) ?? []), item]);
    }
    for (const [parentId, children] of groups)
      groups.set(parentId, ordered(children));

    const build = (parentId: string | null): NavigationNode[] =>
      (groups.get(parentId) ?? []).map((item) => ({
        item,
        children: build(item.id),
      }));

    return build(null);
  }, [items]);

  const filteredTree = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filterNodes = (nodes: NavigationNode[]): NavigationNode[] =>
      nodes
        .map((node) => ({
          ...node,
          children: filterNodes(node.children),
        }))
        .filter((node) => {
          if (!query) return true;
          const { item } = node;
          const searchable = [
            item.labelEn,
            item.labelBn,
            item.descriptionEn,
            item.descriptionBn,
            item.page?.titleEn,
            item.page?.titleBn,
            item.page?.slug,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return searchable.includes(query) || node.children.length > 0;
        });
    return filterNodes(tree);
  }, [search, tree]);

  const groupIds = new Set(
    items.flatMap((item) => (item.parentId ? [item.parentId] : [])),
  );
  const pageCount = items.filter(
    (item) => item.page && !groupIds.has(item.id),
  ).length;
  const groupCount = groupIds.size;
  const visibleCount = items.filter((item) => item.enabled).length;

  const renderNodes = (nodes: NavigationNode[], depth = 0): React.ReactNode =>
    nodes.map(({ item, children }) => {
      const isGroup = children.length > 0;
      const pageUrl = item.page
        ? `/pages/${encodeURIComponent(item.page.slug)}`
        : null;
      const pageTitle = item.page?.titleEn || item.labelEn;
      return (
        <div key={item.id}>
          <div
            className="flex flex-wrap items-center justify-between gap-4 border-b border-black/5 px-4 py-4 last:border-0 sm:px-5"
            style={{
              marginLeft: depth ? `${Math.min(depth, 4) * 16}px` : undefined,
            }}
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="mt-0.5 rounded-xl bg-[var(--color-primary-lighter)] p-2 text-[var(--color-primary-dark)]">
                {isGroup ? <FolderTree size={17} /> : <FileText size={17} />}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[var(--color-ink)]">
                    {item.labelEn}
                  </h3>
                  {item.labelBn ? (
                    <span className="text-sm text-[var(--color-ink-muted)]">
                      {item.labelBn}
                    </span>
                  ) : null}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      item.enabled
                        ? "bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]"
                        : "bg-black/5 text-[var(--color-ink-muted)]"
                    }`}
                  >
                    {item.enabled ? "Visible" : "Hidden"}
                  </span>
                  {isGroup ? (
                    <span className="rounded-full bg-[var(--color-mist)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-ink-soft)]">
                      Menu group
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
                  {item.descriptionEn || item.page?.slug || "No description"}
                  {item.descriptionBn ? ` · ${item.descriptionBn}` : ""}
                </p>
                <p className="mt-1 truncate font-mono text-[11px] text-[var(--color-royal)]">
                  {isGroup
                    ? `${children.length} submenu${children.length === 1 ? "" : "s"}`
                    : pageUrl || "No page assigned"}
                </p>
                {!isGroup && item.page ? (
                  <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
                    {item.page.publishedAt
                      ? "Published layout"
                      : item.page.draftLayout
                        ? "Draft layout"
                        : "Page content ready to design"}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:pl-12">
              {!isGroup && item.page ? (
                <>
                  <Link
                    href={`/admin/navigation/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--color-primary-dark)]"
                  >
                    <LayoutTemplate size={14} /> Edit page
                  </Link>
                  <Link
                    href={`/pages/${encodeURIComponent(item.page.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Preview ${pageTitle}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 px-3 py-2 text-xs font-semibold text-[var(--color-ink-soft)] hover:bg-[var(--color-mist)]"
                  >
                    Preview <ArrowUpRight size={14} />
                  </Link>
                </>
              ) : null}
            </div>
          </div>
          {children.length ? renderNodes(children, depth + 1) : null}
        </div>
      );
    });

  return (
    <section className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary-darker)] to-[var(--color-primary)] p-5 text-white shadow-[var(--shadow-card)] sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">
              Dynamic website pages
            </p>
            <h2 className="mt-2 text-xl font-bold sm:text-2xl">
              Navigation pages &amp; submenus
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">
              Manage every menu page from your live navigation tree. Edit
              layouts, add bilingual sections and forms, preview changes, and
              publish without changing code.
            </p>
          </div>
          <Link
            href="/admin/navigation"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[var(--color-primary-dark)] transition-colors hover:bg-white/90"
          >
            <Settings2 size={16} /> Manage menus <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Pages", value: pageCount, icon: FileText },
          { label: "Menu groups", value: groupCount, icon: FolderTree },
          { label: "Visible items", value: visibleCount, icon: LayoutTemplate },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-[var(--shadow-card)]"
          >
            <span className="rounded-xl bg-[var(--color-mist)] p-2.5 text-[var(--color-primary)]">
              <Icon size={18} />
            </span>
            <div>
              <p className="text-xl font-bold text-[var(--color-ink)]">
                {value}
              </p>
              <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                {label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-[var(--color-ink)]">
            All navigation content
          </h3>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
            Pages and submenu structure stay in sync with the public navigation.
          </p>
        </div>
        <label className="relative w-full max-w-sm">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search pages and menus"
            aria-label="Search navigation pages and menus"
            className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
          />
        </label>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-[var(--color-crimson-light)] p-4 text-sm text-[var(--color-crimson)]"
        >
          {error}
          <button
            type="button"
            onClick={() => void load()}
            className="ml-2 font-bold underline"
          >
            Try again
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-black/5 bg-white p-16 text-sm text-[var(--color-ink-soft)] shadow-[var(--shadow-card)]">
          <Loader2 size={18} className="animate-spin" /> Loading navigation
          pages…
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-[var(--shadow-card)]">
          {filteredTree.length ? (
            renderNodes(filteredTree)
          ) : (
            <div className="px-5 py-14 text-center">
              <FileText
                className="mx-auto text-[var(--color-ink-muted)]"
                size={28}
              />
              <p className="mt-3 text-sm font-semibold text-[var(--color-ink-soft)]">
                {error && !items.length
                  ? "Navigation content could not be loaded."
                  : items.length
                    ? "No pages or menus match your search."
                    : "No navigation menus yet."}
              </p>
              {!items.length && !error ? (
                <Link
                  href="/admin/navigation"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Plus size={15} /> Create your first menu
                </Link>
              ) : null}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
