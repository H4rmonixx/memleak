import type { FsrsCounts as Counts } from "@/components/study/types";

const GROUPS = [
  { key: "new", label: "New", color: "text-violet-700" },
  { key: "learning", label: "Learning", color: "text-rose-700" },
  { key: "review", label: "Review", color: "text-emerald-700" },
] as const;

/** What is left for today; the group of the current item is underlined. */
export function FsrsCounts({
  counts,
  current,
}: {
  counts: Counts;
  current?: keyof Counts;
}) {
  return (
    <ul aria-label="Left for today" className="flex flex-wrap gap-x-4 gap-y-1">
      {GROUPS.map(({ key, label, color }) => (
        <li
          key={key}
          aria-current={key === current || undefined}
          className={`border-b-2 pb-0.5 ${
            key === current ? "border-current" : "border-transparent"
          } ${color}`}
        >
          {label} <span className="font-bold tabular-nums">{counts[key]}</span>
        </li>
      ))}
    </ul>
  );
}
