'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: Array<SelectOption | string>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  id?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function CustomSelect({
  options,
  value,
  defaultValue = '',
  onChange,
  name,
  id,
  placeholder = 'Select',
  required,
  disabled,
  className,
}: CustomSelectProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = isControlled ? value : internalValue;

  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;

  const normalized: SelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt,
  );

  const selectedOption = normalized.find((opt) => opt.value === currentValue);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectValue = (next: string) => {
    if (!isControlled) setInternalValue(next);
    onChange?.(next);
    setOpen(false);
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        const idx = normalized.findIndex((o) => o.value === currentValue);
        setHighlighted(idx >= 0 ? idx : 0);
        setOpen(true);
      } else {
        setHighlighted((prev) => {
          if (normalized.length === 0) return -1;
          return e.key === 'ArrowDown'
            ? (prev + 1) % normalized.length
            : (prev - 1 + normalized.length) % normalized.length;
        });
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (open && highlighted >= 0 && normalized[highlighted]) {
        e.preventDefault();
        selectValue(normalized[highlighted].value);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {name ? (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          required={required}
        />
      ) : null}
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => {
          if (disabled) return;
          const idx = normalized.findIndex((o) => o.value === currentValue);
          setHighlighted(idx);
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          'mt-1.5 flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-4 py-2.5 text-left text-sm font-normal outline-none transition disabled:cursor-not-allowed disabled:opacity-60',
          open
            ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary-light)]'
            : 'border-black/10 hover:border-black/25 focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary-light)]',
          selectedOption ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]',
          className,
        )}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          size={16}
          className={cn(
            'shrink-0 text-[var(--color-ink-soft)] transition-transform duration-200',
            open && 'rotate-180 text-[var(--color-primary)]',
          )}
        />
      </button>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-60 overflow-auto rounded-xl border border-black/10 bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.12)]"
        >
          {placeholder ? (
            <li
              role="option"
              aria-selected={currentValue === ''}
              onClick={() => selectValue('')}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                currentValue === ''
                  ? 'bg-[var(--color-primary-lighter)] font-semibold text-[var(--color-primary-dark)]'
                  : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-mist)]',
              )}
            >
              <span className="truncate">{placeholder}</span>
              {currentValue === '' ? <Check size={15} className="shrink-0" /> : null}
            </li>
          ) : null}
          {normalized.map((opt, idx) => {
            const isSelected = opt.value === currentValue;
            const isHighlighted = idx === highlighted;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlighted(idx)}
                onClick={() => selectValue(opt.value)}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors',
                  isSelected
                    ? 'bg-[var(--color-primary-lighter)] font-semibold text-[var(--color-primary-dark)]'
                    : isHighlighted
                      ? 'bg-[var(--color-mist)] text-[var(--color-ink)]'
                      : 'text-[var(--color-ink)] hover:bg-[var(--color-mist)]',
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected ? <Check size={15} className="shrink-0 text-[var(--color-primary)]" /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
