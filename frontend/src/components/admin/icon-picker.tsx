"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Icon, ICON_OPTIONS } from "@/components/icon";

export function IconPicker({
  value,
  onChange,
  label = "Choose an icon",
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  const [search, setSearch] = useState("");
  const pickerRef = useRef<HTMLDetailsElement>(null);
  const options = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? ICON_OPTIONS.filter(
          (option) =>
            option.name.includes(query) ||
            option.label.toLowerCase().includes(query),
        )
      : ICON_OPTIONS;
  }, [search]);
  const selected = ICON_OPTIONS.find((option) => option.name === value);

  return (
    <div className="min-w-0">
      <span className="block text-xs font-semibold text-[var(--color-ink-soft)]">
        {label}
      </span>
      <details ref={pickerRef} className="group mt-1.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-black/10 bg-white px-2.5 py-2 text-xs font-semibold text-[var(--color-ink)] marker:hidden">
          <span className="flex min-w-0 items-center gap-2">
            <Icon
              name={value}
              size={17}
              className="shrink-0 text-[var(--color-primary)]"
            />
            <span className="truncate">
              {selected?.label || value || "Heart"}
            </span>
          </span>
          <ChevronDown
            size={14}
            className="shrink-0 transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="mt-2 rounded-xl border border-black/10 bg-white p-2.5 shadow-sm">
          <label className="relative block">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-ink-muted)]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find an icon"
              aria-label="Search icons"
              className="w-full rounded-lg border border-black/10 py-2 pl-8 pr-2 text-xs outline-none focus:ring-2 focus:ring-[var(--color-primary-light)]"
            />
          </label>
          <div
            role="listbox"
            aria-label="Available icons"
            className="mt-2 grid max-h-40 grid-cols-6 gap-1 overflow-y-auto sm:grid-cols-8"
          >
            {options.map((option) => {
              const isSelected = option.name === value;
              return (
                <button
                  key={option.name}
                  type="button"
                  role="option"
                  aria-label={option.label}
                  aria-selected={isSelected}
                  title={option.label}
                  onClick={() => {
                    onChange(option.name);
                    setSearch("");
                    if (pickerRef.current) pickerRef.current.open = false;
                  }}
                  className={`flex h-9 items-center justify-center rounded-lg border transition-colors ${
                    isSelected
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)] text-[var(--color-primary-dark)]"
                      : "border-transparent text-[var(--color-ink-soft)] hover:border-black/10 hover:bg-[var(--color-mist)]"
                  }`}
                >
                  <Icon name={option.name} size={17} />
                </button>
              );
            })}
          </div>
          {options.length === 0 ? (
            <p className="py-3 text-center text-xs text-[var(--color-ink-muted)]">
              No icons match your search.
            </p>
          ) : null}
          <p className="mt-2 text-[10px] text-[var(--color-ink-muted)]">
            {options.length} icons from the shared Lucide library
          </p>
        </div>
      </details>
    </div>
  );
}
