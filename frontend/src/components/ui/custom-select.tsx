'use client';

import { useState } from 'react';
import { SelectMenu } from './select-menu';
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

export function CustomSelect({ options, value, defaultValue = '', onChange, name, id, placeholder = 'Select', required, disabled, className }: CustomSelectProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const current = value ?? internalValue;
  const normalized = options.map((option) => typeof option === 'string' ? { value: option, label: option } : option);
  const items = normalized.some((option) => option.value === '') ? normalized : [{ value: '', label: placeholder }, ...normalized];
  return (
    <span className="block w-full">
      {name && <input type="hidden" name={name} value={current} required={required} />}
      <SelectMenu options={items} value={current} id={id} disabled={disabled} placeholder={placeholder}
        className={cn('mt-1.5 w-full rounded-xl px-4 py-2.5 font-normal', className)}
        onValueChange={(next) => {
          if (value === undefined) setInternalValue(next);
          onChange?.(next);
        }} />
    </span>
  );
}
