'use client';

import { Children, Fragment, isValidElement, useRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import { SelectMenu, type MenuOption } from './select-menu';

function readOptions(children: ReactNode): MenuOption[] {
  const options: MenuOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>(child)) return;
    if (child.type === Fragment) options.push(...readOptions(child.props.children));
    else if (child.type === 'option') {
      const label = child.props.children;
      options.push({ value: String(child.props.value ?? label ?? ''), label, disabled: child.props.disabled });
    }
  });
  return options;
}

/** Keeps the existing select change-event interface for controlled forms. */
export function StyledSelect({ children, className, id, disabled, value, 'aria-label': label, 'aria-labelledby': labelledBy, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  const native = useRef<HTMLSelectElement>(null);
  const options = readOptions(children);
  return (
    <>
      <SelectMenu options={options} value={String(value ?? '')} className={className} id={id}
        disabled={disabled} aria-label={label} aria-labelledby={labelledBy}
        onValueChange={(next) => {
          if (!native.current) return;
          native.current.value = next;
          native.current.dispatchEvent(new Event('change', { bubbles: true }));
        }} />
      <select {...props} ref={native} hidden aria-hidden="true" tabIndex={-1} disabled={disabled} value={value}>
        {children}
      </select>
    </>
  );
}
