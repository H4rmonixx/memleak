"use client";

import { Search } from "lucide-react";

export function SearchInput({
  value,
  onChange,
  ariaLabel,
  placeholder,
  labelClassName,
  inputClassName,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder: string;
  labelClassName: string;
  inputClassName: string;
}) {
  return (
    <label className={labelClassName}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={inputClassName}
      />
    </label>
  );
}
