"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/Input";

export function SearchInput({
  value,
  onChange,
  ariaLabel,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={`relative block ${className}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
      />
      <Input
        type="search"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        // Inline, because px-3 in the shared styles would compete with pl-10.
        style={{ paddingLeft: "2.5rem" }}
      />
    </label>
  );
}
