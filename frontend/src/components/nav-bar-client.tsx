"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, User, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { assetUrl } from "@/lib/api";
import { useModalFocus } from "@/lib/use-modal-focus";

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  desc?: string;
  isGroup?: boolean;
  children?: NavItem[];
}

function LangSegment() {
  const { lang, setLang } = useI18n();
  const isEn = lang === "en";
  const nextLanguage = isEn ? "Bangla" : "English";

  return (
    <button
      type="button"
      onClick={() => setLang(isEn ? "bn" : "en")}
      className="inline-flex h-8 min-w-9 items-center justify-center rounded-lg border border-black/10 bg-white px-2 text-[11px] font-bold text-[var(--color-primary)] shadow-sm transition-colors hover:bg-[var(--color-mist)]"
      aria-label={`Switch to ${nextLanguage}`}
      aria-pressed={!isEn}
      title={`Switch to ${nextLanguage}`}
    >
      {isEn ? "EN" : "বাং"}
    </button>
  );
}

export function NavBarClient({
  items,
  logo,
  siteName,
  donateLabel,
  profileLabel,
  menuLabel,
}: {
  items: NavItem[];
  logo: string;
  siteName: string;
  donateLabel: string;
  profileLabel: string;
  menuLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [openDropdowns, setOpenDropdowns] = useState<Set<string>>(new Set());
  const [openMobileGroups, setOpenMobileGroups] = useState<Set<string>>(new Set());
  const [visible, setVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setOpen(false), []);
  useModalFocus(open, drawerRef, closeDrawer);
  const pathname = usePathname();
  const { lang } = useI18n();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdowns(new Set());
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDropdowns(new Set());
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY <= 100) {
        setVisible(true);
      } else if (currentScrollY > lastScrollY) {
        setVisible(false);
        setOpenDropdowns(new Set());
      } else {
        setVisible(true);
      }
      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [lastScrollY]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1280) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isHrefActive = (href: string) => {
    const path = href.split(/[?#]/, 1)[0];
    return pathname === path || (path !== "/" && pathname?.startsWith(`${path}/`));
  };

  const isItemActive = (item: NavItem): boolean =>
    Boolean(
      (item.href && isHrefActive(item.href)) ||
        item.children?.some((child) => isItemActive(child)),
    );

  const descendants = (item: NavItem): string[] => [
    item.id,
    ...(item.children ?? []).flatMap(descendants),
  ];

  const toggleDropdown = (item: NavItem) => {
    const ids = descendants(item);
    setOpenDropdowns((current) => {
      const next = new Set(current);
      if (next.has(item.id)) ids.forEach((id) => next.delete(id));
      else next.add(item.id);
      return next;
    });
  };

  const closeDropdown = (item: NavItem) => {
    const ids = descendants(item);
    setOpenDropdowns((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const toggleMobileGroup = (id: string) => {
    setOpenMobileGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderDesktopItem = (item: NavItem, depth = 0): React.ReactNode => {
    const children = item.children ?? [];
    if (children.length === 0 && !item.isGroup) {
      const active = Boolean(item.href && isHrefActive(item.href));
      return (
        <Link
          key={item.id}
          href={item.href || "/"}
          onClick={() => setOpenDropdowns(new Set())}
          className={
            depth === 0
              ? `group relative whitespace-nowrap py-2 text-[13px] font-semibold transition-colors 2xl:text-sm ${
                  active
                    ? "font-bold text-[var(--color-primary)]"
                    : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                }`
              : `block rounded-xl px-3.5 py-2.5 transition-colors ${
                  active
                    ? "bg-[var(--color-primary-lighter)] text-[var(--color-primary-dark)]"
                    : "hover:bg-[var(--color-mist)]"
                }`
          }
        >
          <span className={depth === 0 ? undefined : "text-sm font-bold leading-snug text-[var(--color-ink)]"}>
            {item.label}
          </span>
          {depth > 0 && item.desc ? (
            <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-muted)]">
              {item.desc}
            </p>
          ) : null}
          {depth === 0 ? (
            <span
              className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-all duration-200 ${
                active
                  ? "scale-x-100 bg-[var(--color-primary)] opacity-100"
                  : "scale-x-0 bg-[var(--color-primary)] opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
              }`}
            />
          ) : null}
        </Link>
      );
    }

    const isOpen = openDropdowns.has(item.id);
    const active = isItemActive(item);
    return (
      <div
        key={item.id}
        className="relative"
        onMouseEnter={() =>
          setOpenDropdowns((current) => new Set(current).add(item.id))
        }
        onMouseLeave={() => closeDropdown(item)}
      >
        <button
          type="button"
          onClick={() => toggleDropdown(item)}
          aria-expanded={isOpen}
          className={
            depth === 0
              ? `group relative inline-flex cursor-pointer items-center gap-1 whitespace-nowrap py-2 text-[13px] font-semibold transition-colors 2xl:text-sm ${
                  active || isOpen
                    ? "font-bold text-[var(--color-primary)]"
                    : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                }`
              : `flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-bold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-mist)]`
          }
        >
          <span>{item.label}</span>
          <ChevronDown
            size={14}
            className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          />
          {depth === 0 ? (
            <span
              className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--color-primary)] transition-all duration-200 ${
                active || isOpen ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              }`}
            />
          ) : null}
        </button>

        {isOpen ? (
          <div
            className={`absolute z-30 ${
              depth === 0 ? "left-0 top-full pt-2" : "left-full top-0 pl-2"
            }`}
          >
            <div className="w-72 rounded-2xl border border-black/10 bg-white p-2 shadow-[0_14px_34px_rgba(0,0,0,0.12)]">
              {children.map((child) => renderDesktopItem(child, depth + 1))}
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const renderMobileItem = (item: NavItem, depth = 0): React.ReactNode => {
    const children = item.children ?? [];
    if (children.length === 0 && !item.isGroup) {
      const active = Boolean(item.href && isHrefActive(item.href));
      return (
        <Link
          key={item.id}
          href={item.href || "/"}
          onClick={() => setOpen(false)}
          className={`rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
            active
              ? "bg-[var(--color-primary-lighter)] font-bold text-[var(--color-primary)]"
              : "text-[var(--color-ink)] hover:bg-[var(--color-mist)]"
          }`}
        >
          {item.label}
        </Link>
      );
    }

    const expanded = openMobileGroups.has(item.id);
    return (
      <div
        key={item.id}
        className={`rounded-xl bg-[var(--color-mist)]/50 ${depth > 0 ? "ml-3" : ""}`}
      >
        <button
          type="button"
          onClick={() => toggleMobileGroup(item.id)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-bold text-[var(--color-ink)]"
        >
          <span>{item.label}</span>
          <ChevronDown
            size={16}
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
        {expanded ? (
          <div className="flex flex-col gap-1 pb-2 pl-3 pr-2">
            {children.map((child) => renderMobileItem(child, depth + 1))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 px-2 pt-[env(safe-area-inset-top,0.5rem)] transition-transform duration-300 md:px-6 md:pt-4 ${
          visible ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 rounded-xl border border-black/10 bg-white/95 px-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md md:h-[70px] md:gap-3 md:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center justify-center"
          >
            <img
              src={assetUrl(logo)}
              alt={siteName}
              className="h-8 w-8 rounded-xl object-cover md:h-10 md:w-10"
            />
          </Link>

          {/* Center: Desktop Navigation Links + Dropdowns */}
          <nav
            ref={navRef}
            className="hidden items-center gap-5 xl:flex 2xl:gap-7"
          >
            {items.map((item) => renderDesktopItem(item))}
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex">
              <LangSegment />
            </div>

            <Link
              href="/account"
              className="hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-gold-deep)] bg-[#fdf8e6] text-[#6b4700] transition-colors hover:bg-[#faeec5] sm:inline-flex"
              aria-label={profileLabel}
              title={profileLabel}
            >
              <User size={18} />
            </Link>

            <Link
              href="/donate"
              className="inline-flex h-9 min-w-[96px] items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 text-xs font-bold text-white shadow-sm transition-all hover:bg-[var(--color-primary-dark)] hover:shadow-md sm:h-10 sm:min-w-[118px] sm:text-sm"
            >
              {donateLabel}
            </Link>

            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--color-ink)] hover:bg-[var(--color-primary-lighter)] xl:hidden"
              onClick={() => setOpen(true)}
              aria-label={menuLabel}
              aria-expanded={open}
              aria-controls="site-navigation-drawer"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Drawer Navigation */}
      {open && (
        <div className="fixed inset-0 z-[70] xl:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={() => setOpen(false)}
          />

          <div
            ref={drawerRef}
            id="site-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={menuLabel}
            tabIndex={-1}
            className="fixed inset-y-0 right-0 flex w-[320px] max-w-[85vw] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-black/5 px-5">
              <div className="flex items-center">
                <img
                  src={assetUrl(logo)}
                  alt={siteName}
                  className="h-7 w-7 rounded-lg object-cover"
                />
              </div>
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--color-ink-soft)] hover:bg-black/5"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <nav className="flex flex-col gap-1">
                {items.map((item) => renderMobileItem(item))}
              </nav>

              <div className="mt-4 border-t border-black/5 pt-4">
                <Link
                  href="/account"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[var(--color-ink)] hover:bg-[var(--color-mist)]"
                >
                  <User size={18} className="text-[var(--color-gold-deep)]" />
                  <span>{profileLabel}</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-black/5 bg-[var(--color-mist)] p-4">
              <div className="flex justify-center">
                <LangSegment />
              </div>
              <Link
                href="/donate"
                onClick={() => setOpen(false)}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-[var(--color-primary)] text-sm font-bold text-white shadow-sm hover:bg-[var(--color-primary-dark)]"
              >
                {donateLabel}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
