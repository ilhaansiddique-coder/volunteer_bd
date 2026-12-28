'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MenuOption = { value: string; label: ReactNode; disabled?: boolean };

function optionText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(optionText).join('');
  return '';
}

export function SelectMenu({ options, value, onValueChange, className, id, disabled, placeholder = 'Select', ...aria }: {
  options: MenuOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  id?: string;
  disabled?: boolean;
  placeholder?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}) {
  const generatedId = useId();
  const listId = `${id || generatedId}-options`;
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [position, setPosition] = useState<CSSProperties>({});
  const selected = options.findIndex((option) => option.value === value);
  const enabled = options.flatMap((option, index) => option.disabled ? [] : [index]);

  function placeMenu() {
    if (!trigger.current) return;
    const rect = trigger.current.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - 16);
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const desired = Math.min(options.length * 40 + 12, 260);
    const up = below < desired && above > below;
    const maxHeight = Math.max(40, Math.min(260, up ? above : below));
    setPosition({
      position: 'fixed',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      top: up ? Math.max(8, rect.top - Math.min(desired, maxHeight) - 4) : rect.bottom + 4,
      width,
      maxHeight,
    });
  }

  function show(index = selected) {
    if (disabled) return;
    placeMenu();
    setActive(index >= 0 && !options[index]?.disabled ? index : (enabled[0] ?? -1));
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    setOpen(false);
    onValueChange(option.value);
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node) && !menu.current?.contains(event.target as Node)) setOpen(false);
    };
    const reposition = () => placeMenu();
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  // The menu is repositioned when its option count changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, options.length]);

  useEffect(() => {
    if (!open || active < 0 || !menu.current) return;
    const item = menu.current.children[active] as HTMLElement | undefined;
    if (item) {
      if (item.offsetTop < menu.current.scrollTop) menu.current.scrollTop = item.offsetTop;
      else if (item.offsetTop + item.offsetHeight > menu.current.scrollTop + menu.current.clientHeight)
        menu.current.scrollTop = item.offsetTop + item.offsetHeight - menu.current.clientHeight;
    }
  }, [active, open]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const current = enabled.indexOf(active);
      if (enabled.length) setActive(enabled[(current + direction + enabled.length) % enabled.length]);
    } else if (open && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      setActive(event.key === 'Home' ? (enabled[0] ?? -1) : (enabled.at(-1) ?? -1));
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      search.current = { text: (now - search.current.time < 700 ? search.current.text : '') + event.key.toLocaleLowerCase(), time: now };
      const match = enabled.find((index) => optionText(options[index].label).toLocaleLowerCase().startsWith(search.current.text));
      if (match !== undefined) {
        event.preventDefault();
        if (!open) show(match);
        else setActive(match);
      }
    }
  }

  const cleanedClass = className?.split(/\s+/).filter((part) => !['block', 'inline', 'inline-block', 'flex', 'inline-flex'].includes(part)).join(' ');
  return (
    <span className={cn('relative inline-block max-w-full align-middle', className?.includes('w-full') && 'w-full')}>
      <button
        ref={trigger} type="button" id={id} disabled={disabled}
        {...aria} role="combobox" aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        onClick={() => open ? setOpen(false) : show()}
        onKeyDown={onKeyDown}
        className={cn(
          'flex min-h-10 min-w-20 cursor-pointer items-center justify-between gap-3 rounded-xl border border-black/15 bg-white px-3 py-2 text-left text-sm font-medium text-[var(--color-ink)] outline-none transition focus-visible:border-green-700 focus-visible:ring-2 focus-visible:ring-green-600/25 disabled:cursor-not-allowed disabled:opacity-60',
          cleanedClass,
          open && 'border-green-700 ring-2 ring-green-600/20',
        )}
      >
        <span className="min-w-0 truncate">{selected >= 0 ? options[selected].label : placeholder}</span>
        <ChevronDown aria-hidden size={16} className={cn('shrink-0 text-green-700 transition-transform', open && 'rotate-180')} />
      </button>
      {open && createPortal(
        <ul ref={menu} id={listId} role="listbox" aria-label={aria['aria-label']} aria-labelledby={aria['aria-labelledby'] || (!aria['aria-label'] ? id : undefined)}
          style={position} className="z-[10000] overflow-auto rounded-xl border border-black/10 bg-white p-1.5 shadow-xl">
          {options.map((option, index) => (
            <li key={`${option.value}-${index}`} id={`${listId}-${index}`} role="option"
              aria-selected={index === selected} aria-disabled={option.disabled || undefined}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => !option.disabled && setActive(index)}
              onClick={() => choose(index)}
              className={cn(
                'flex min-h-9 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-[var(--color-ink)]',
                option.disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer',
                index === selected ? 'bg-green-50 font-semibold text-green-800' : index === active && 'bg-green-50',
              )}>
              <span className="min-w-0 break-words">{option.label}</span>
              {index === selected && <Check aria-hidden size={15} className="shrink-0 text-green-700" />}
            </li>
          ))}
        </ul>, document.body,
      )}
    </span>
  );
}
