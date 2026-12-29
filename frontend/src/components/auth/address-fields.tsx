'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { clientApi } from '@/lib/api';
import type { AddressParts } from '@/lib/address';

export interface GeoStationNode {
  id: string;
  nameEn: string;
  nameBn: string | null;
}

export interface GeoDistrictNode {
  id: string;
  nameEn: string;
  nameBn: string | null;
  stations: GeoStationNode[];
}

export interface GeoDivisionNode {
  id: string;
  nameEn: string;
  nameBn: string | null;
  districts: GeoDistrictNode[];
}

interface FlatStation {
  name: string;
  nameBn: string | null;
  district: string;
  districtBn: string | null;
  division: string;
  divisionBn: string | null;
}

interface AutoOption {
  value: string;
  label: string;
  searchText?: string;
}

let geoCache: Promise<GeoDivisionNode[]> | null = null;

function loadGeo(): Promise<GeoDivisionNode[]> {
  if (!geoCache) {
    geoCache = clientApi<GeoDivisionNode[]>('/public/geo').catch((err) => {
      geoCache = null;
      throw err;
    });
  }
  return geoCache;
}

const inputClass =
  'mt-1.5 w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-normal text-[var(--color-ink)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)]';

function AutoCompleteSelect({
  options,
  value,
  onChange,
  placeholder,
  disabled,
  emptyText,
}: {
  options: AutoOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
  emptyText: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const selectedLabel = useMemo(
    () => options.find((opt) => opt.value === value)?.label ?? '',
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.searchText || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  // Keep the keyboard-highlighted option visible inside the scrollable dropdown
  useEffect(() => {
    if (!open || activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.children[activeIndex] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, filtered.length]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const selectOption = (opt: AutoOption) => {
    onChange(opt.value);
    setOpen(false);
    setQuery('');
    setActiveIndex(-1);
    inputRef.current?.blur();
  };

  return (
    <div ref={containerRef} className="relative mt-1.5">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          type="text"
          disabled={disabled}
          value={open ? query : selectedLabel}
          placeholder={selectedLabel || placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          onFocus={() => {
            if (disabled) return;
            setOpen(true);
            setQuery('');
            const idx = options.findIndex((o) => o.value === value);
            setActiveIndex(idx >= 0 ? idx : 0);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
            setActiveIndex(0);
          }}
          onKeyDown={(e) => {
            if (!open) {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setOpen(true);
                setQuery('');
                setActiveIndex(0);
              }
              return;
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) =>
                filtered.length ? (prev < 0 ? 0 : (prev + 1) % filtered.length) : -1,
              );
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) =>
                filtered.length
                  ? prev <= 0
                    ? filtered.length - 1
                    : prev - 1
                  : -1,
              );
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const target =
                activeIndex >= 0 && filtered[activeIndex]
                  ? filtered[activeIndex]
                  : filtered.length > 0
                    ? filtered[0]
                    : null;
              if (target) selectOption(target);
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setOpen(false);
              setQuery('');
              setActiveIndex(-1);
              inputRef.current?.blur();
            }
          }}
          className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-4 pr-14 text-sm font-normal text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-light)] disabled:cursor-not-allowed disabled:opacity-60"
        />
        <div className="absolute right-2 flex items-center gap-0.5">
          {!disabled && (value || query) ? (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Clear"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setQuery('');
                onChange('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              className="rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-black/5 hover:text-[var(--color-ink)]"
            >
              <X size={14} />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Toggle options"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (disabled) return;
              const nextOpen = !open;
              setOpen(nextOpen);
              setQuery('');
              setActiveIndex(nextOpen ? 0 : -1);
              if (nextOpen) inputRef.current?.focus();
            }}
            className="rounded-md p-1 text-[var(--color-ink-muted)] hover:bg-black/5 hover:text-[var(--color-ink)] disabled:opacity-50"
          >
            <ChevronDown size={15} className={open ? 'rotate-180 transition' : 'transition'} />
          </button>
        </div>
      </div>

      {open && !disabled ? (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute inset-x-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-xl border border-black/10 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-2.5 text-sm font-normal text-[var(--color-ink-muted)]">
              {emptyText}
            </li>
          ) : (
            filtered.map((opt, idx) => {
              const selected = opt.value === value;
              const active = idx === activeIndex;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectOption(opt);
                  }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`cursor-pointer px-4 py-2 text-sm transition ${
                    active
                      ? 'bg-[#e8f2fc] font-semibold text-[#0a5cc8]'
                      : selected
                        ? 'bg-[var(--color-primary-lighter)] font-semibold text-[var(--color-primary-dark)]'
                        : 'font-normal text-[var(--color-ink)] hover:bg-[#e8f2fc]'
                  }`}
                >
                  {opt.label}
                </li>
              );
            })
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function AddressFields({
  value,
  onChange,
  bn,
  disabled,
}: {
  value: AddressParts;
  onChange: (next: AddressParts) => void;
  bn: boolean;
  disabled?: boolean;
}) {
  const [divisions, setDivisions] = useState<GeoDivisionNode[]>([]);
  const [geoError, setGeoError] = useState(false);

  useEffect(() => {
    let alive = true;
    loadGeo()
      .then((tree) => {
        if (alive) setDivisions(tree);
      })
      .catch(() => {
        if (alive) setGeoError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const stations = useMemo<FlatStation[]>(
    () =>
      divisions.flatMap((div) =>
        div.districts.flatMap((d) =>
          d.stations.map((s) => ({
            name: s.nameEn,
            nameBn: s.nameBn,
            district: d.nameEn,
            districtBn: d.nameBn,
            division: div.nameEn,
            divisionBn: div.nameBn,
          })),
        ),
      ),
    [divisions],
  );

  const districts = useMemo(
    () =>
      Array.from(
        new Map(
          divisions.flatMap((div) =>
            div.districts.map((d) => [
              d.nameEn,
              { en: d.nameEn, bn: d.nameBn, division: div.nameEn, divisionBn: div.nameBn },
            ] as const),
          ),
        ).values(),
      ),
    [divisions],
  );

  const set = (patch: Partial<AddressParts>) => onChange({ ...value, ...patch });

  const stationIndex = stations.findIndex(
    (s) => s.name === value.policeStation && s.district === value.district,
  );
  const fallbackStationIndex = stationIndex < 0
    ? stations.findIndex((s) => s.name === value.policeStation)
    : -1;
  const currentStationIdx = stationIndex >= 0 ? stationIndex : fallbackStationIndex;

  const stationOptions: AutoOption[] = stations.map((s, i) => ({
    value: String(i),
    label: bn
      ? `${s.nameBn || s.name} — ${s.districtBn || s.district}`
      : `${s.name} — ${s.district}`,
    searchText: `${s.name} ${s.nameBn || ''} ${s.district} ${s.districtBn || ''} ${s.division} ${s.divisionBn || ''}`,
  }));
  const stationSelectValue =
    currentStationIdx >= 0
      ? String(currentStationIdx)
      : value.policeStation
        ? `custom:${value.policeStation}`
        : '';
  if (value.policeStation && currentStationIdx < 0) {
    stationOptions.push({ value: `custom:${value.policeStation}`, label: value.policeStation });
  }

  const districtOptions: AutoOption[] = districts.map((d) => ({
    value: d.en,
    label: bn ? d.bn || d.en : d.en,
    searchText: `${d.en} ${d.bn || ''} ${d.division} ${d.divisionBn || ''}`,
  }));
  if (value.district && !districts.some((d) => d.en === value.district)) {
    districtOptions.push({ value: value.district, label: value.district });
  }

  const divisionOptions: AutoOption[] = divisions.map((div) => ({
    value: div.nameEn,
    label: bn ? div.nameBn || div.nameEn : div.nameEn,
    searchText: `${div.nameEn} ${div.nameBn || ''}`,
  }));
  if (value.division && !divisions.some((div) => div.nameEn === value.division)) {
    divisionOptions.push({ value: value.division, label: value.division });
  }

  const onStation = (v: string) => {
    if (!v) {
      set({ policeStation: '' });
      return;
    }
    if (v.startsWith('custom:')) {
      set({ policeStation: v.slice(7) });
      return;
    }
    const s = stations[Number(v)];
    if (!s) return;
    set({ policeStation: s.name, district: s.district, division: s.division });
  };

  const onDistrict = (v: string) => {
    if (!v) {
      set({ district: '' });
      return;
    }
    const d = districts.find((x) => x.en === v);
    set({ district: v, ...(d?.division ? { division: d.division } : {}) });
  };

  const emptyText = bn ? 'কোনো ফলাফল পাওয়া যায়নি' : 'No matching results';

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {geoError ? (
        <p className="text-xs text-[var(--color-crimson)] sm:col-span-2">
          {bn
            ? 'ঠিকানার তালিকা লোড করা যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।'
            : 'Could not load the address list. Please refresh and try again.'}
        </p>
      ) : null}
      <label className="block text-sm font-semibold text-[var(--color-ink-soft)] sm:col-span-2">
        {bn ? 'ঠিকানা (বাসা/রোড)' : 'Address (house/road)'}
        <input
          value={value.line}
          disabled={disabled}
          onChange={(e) => set({ line: e.target.value })}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
        {bn ? 'গ্রাম' : 'Village'}
        <input
          value={value.village}
          disabled={disabled}
          onChange={(e) => set({ village: e.target.value })}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-semibold text-[var(--color-ink-soft)]">
        {bn ? 'ইউনিয়ন' : 'Union'}
        <input
          value={value.union}
          disabled={disabled}
          onChange={(e) => set({ union: e.target.value })}
          className={inputClass}
        />
      </label>
      <div className="block text-sm font-semibold text-[var(--color-ink-soft)]">
        {bn ? 'থানা *' : 'Police station *'}
        <AutoCompleteSelect
          options={stationOptions}
          value={stationSelectValue}
          onChange={onStation}
          placeholder={bn ? 'লিখুন বা নির্বাচন করুন' : 'Type or select'}
          disabled={disabled || divisions.length === 0}
          emptyText={emptyText}
        />
      </div>
      <div className="block text-sm font-semibold text-[var(--color-ink-soft)]">
        {bn ? 'জেলা *' : 'District *'}
        <AutoCompleteSelect
          options={districtOptions}
          value={value.district}
          onChange={onDistrict}
          placeholder={bn ? 'লিখুন বা নির্বাচন করুন' : 'Type or select'}
          disabled={disabled || divisions.length === 0}
          emptyText={emptyText}
        />
      </div>
      <div className="block text-sm font-semibold text-[var(--color-ink-soft)]">
        {bn ? 'বিভাগ *' : 'Division *'}
        <AutoCompleteSelect
          options={divisionOptions}
          value={value.division}
          onChange={(v) => set({ division: v })}
          placeholder={bn ? 'লিখুন বা নির্বাচন করুন' : 'Type or select'}
          disabled={disabled || divisions.length === 0}
          emptyText={emptyText}
        />
      </div>
    </div>
  );
}
