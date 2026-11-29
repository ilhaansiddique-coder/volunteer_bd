"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, User, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { assetUrl } from "@/lib/api";
import { useModalFocus } from "@/lib/use-modal-focus";

export interface NavChildItem {
  label: string;
  href: string;
  desc?: string;
}

export interface NavItem {
  label: string;
  href?: string;
  children?: NavChildItem[];
}

function LangSegment() {
  const { lang, setLang } = useI18n();
  const isEn = lang === "en";

  return (
    <div className="inline-flex h-9 items-center rounded-lg bg-[var(--color-mist)] p-0.5 text-xs font-bold text-[var(--color-ink-soft)]">
      <button
        type="button"
        onClick={() => {
          if (!isEn) setLang("en");
        }}
        className={`flex h-8 items-center rounded-md px-3 font-semibold transition-all ${
          isEn
            ? "bg-white text-[var(--color-primary)] shadow-sm"
            : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
        }`}
        aria-label="Switch to English"
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => {
          if (isEn) setLang("bn");
        }}
        className={`flex h-8 items-center rounded-md px-3 font-semibold transition-all ${
          !isEn
            ? "bg-white text-[var(--color-primary)] shadow-sm"
            : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
        }`}
        aria-label="Switch to Bangla"
      >
        বাংলা
      </button>
    </div>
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
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [openMobileGroup, setOpenMobileGroup] = useState<string | null>(null);
  const [visible, setVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const navRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setOpen(false), []);
  useModalFocus(open, drawerRef, closeDrawer);
  const pathname = usePathname();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenDropdown(null);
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
        setOpenDropdown(null);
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

  const isChildActive = (item: NavItem) =>
    Boolean(
      item.children?.some(
        (c) =>
          pathname === c.href ||
          (c.href !== "/" && pathname?.startsWith(`${c.href}/`)),
      ),
    );

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 px-2 pt-[env(safe-area-inset-top,0.5rem)] transition-transform duration-300 md:px-6 md:pt-4 ${
          visible ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 rounded-xl border border-black/10 bg-white/95 px-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)] backdrop-blur-md md:h-[70px] md:gap-3 md:px-6">
          {/* Left: Brand Logo & Title */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src={assetUrl(logo)}
              alt={siteName}
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div className="hidden leading-tight sm:block">
              <div className="text-sm font-bold text-[var(--color-ink)] xl:text-base">
                {siteName}
              </div>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links + Dropdowns */}
          <nav
            ref={navRef}
            className="hidden items-center gap-5 xl:flex 2xl:gap-7"
          >
            {items.map((item) => {
              if (item.children && item.children.length > 0) {
                const isOpen = openDropdown === item.label;
                const active = isChildActive(item);
                return (
                  <div
                    key={item.label}
                    className="relative"
                    onMouseEnter={() => setOpenDropdown(item.label)}
                    onMouseLeave={() =>
                      setOpenDropdown((cur) =>
                        cur === item.label ? null : cur,
                      )
                    }
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown((cur) =>
                          cur === item.label ? null : item.label,
                        )
                      }
                      aria-expanded={isOpen}
                      className={`group relative inline-flex cursor-pointer items-center gap-1 whitespace-nowrap py-2 text-[13px] font-semibold transition-colors 2xl:text-sm ${
                        active || isOpen
                          ? "font-bold text-[var(--color-primary)]"
                          : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      />
                      <span
                        className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--color-primary)] transition-all duration-200 ${
                          active || isOpen
                            ? "scale-x-100 opacity-100"
                            : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                        }`}
                      />
                    </button>

                    {isOpen ? (
                      <div className="absolute left-0 top-full pt-2">
                        <div className="w-72 rounded-2xl border border-black/10 bg-white p-2 shadow-[0_14px_34px_rgba(0,0,0,0.12)]">
                          {item.children.map((child) => {
                            const childActive =
                              pathname === child.href ||
                              (child.href !== "/" &&
                                pathname?.startsWith(`${child.href}/`));
                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                onClick={() => setOpenDropdown(null)}
                                className={`block rounded-xl px-3.5 py-2.5 transition-colors ${
                                  childActive
                                    ? "bg-[var(--color-primary-lighter)] text-[var(--color-primary-dark)]"
                                    : "hover:bg-[var(--color-mist)]"
                                }`}
                              >
                                <p className="text-sm font-bold leading-snug text-[var(--color-ink)]">
                                  {child.label}
                                </p>
                                {child.desc ? (
                                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-ink-muted)]">
                                    {child.desc}
                                  </p>
                                ) : null}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              }

              const active = pathname === item.href;
              return (
                <Link
                  key={item.href || item.label}
                  href={item.href || "/"}
                  className={`group relative whitespace-nowrap py-2 text-[13px] font-semibold transition-colors 2xl:text-sm ${
                    active
                      ? "font-bold text-[var(--color-primary)]"
                      : "text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-all duration-200 ${
                      active
                        ? "scale-x-100 bg-[var(--color-primary)] opacity-100"
                        : "scale-x-0 bg-[var(--color-primary)] opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                    }`}
                  />
                </Link>
              );
            })}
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
              <div className="flex items-center gap-2.5">
                <img
                  src={assetUrl(logo)}
                  alt={siteName}
                  className="h-8 w-8 rounded-lg object-cover"
                />
                <span className="text-sm font-bold text-[var(--color-ink)]">
                  {siteName}
                </span>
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
                {items.map((item) => {
                  if (item.children && item.children.length > 0) {
                    const expanded = openMobileGroup === item.label;
                    return (
                      <div
                        key={item.label}
                        className="rounded-xl bg-[var(--color-mist)]/50"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMobileGroup((cur) =>
                              cur === item.label ? null : item.label,
                            )
                          }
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
                            {item.children.map((child) => {
                              const childActive = pathname === child.href;
                              return (
                                <Link
                                  key={child.href}
                                  href={child.href}
                                  onClick={() => setOpen(false)}
                                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                                    childActive
                                      ? "bg-[var(--color-primary-lighter)] font-bold text-[var(--color-primary)]"
                                      : "text-[var(--color-ink-soft)] hover:bg-white"
                                  }`}
                                >
                                  {child.label}
                                </Link>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  }

                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href || item.label}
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
                })}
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
