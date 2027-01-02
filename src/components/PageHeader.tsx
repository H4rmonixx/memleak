import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/Breadcrumbs";

const DASHBOARD_TRAIL: BreadcrumbItem[] = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/dashboard" },
];

/** The title of a page, the way to it from the dashboard, and its buttons. */
export function PageHeader({
  title,
  breadcrumbs = [],
  actions,
}: {
  title: string;
  /** The steps after "Dashboard". */
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <h1 className="text-4xl font-bold tracking-tight wrap-anywhere text-slate-950 sm:text-5xl">
          {title}
        </h1>
        <Breadcrumbs
          items={[...DASHBOARD_TRAIL, ...breadcrumbs]}
          className="mt-2"
        />
      </div>
      {actions}
    </div>
  );
}
