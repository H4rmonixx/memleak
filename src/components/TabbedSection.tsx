"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export type TabbedSectionTab = {
  id: string;
  label: ReactNode;
  content: ReactNode;
};

export function TabbedSection({
  id,
  ariaLabel,
  tabListLabel = ariaLabel,
  tabs,
  defaultTabId,
  appearance = "pills",
  className,
  tabListClassName = "",
  panelClassName = "",
}: {
  id: string;
  ariaLabel: string;
  tabListLabel?: string;
  tabs: TabbedSectionTab[];
  defaultTabId?: string;
  appearance?: "pills" | "underline";
  className?: string;
  tabListClassName?: string;
  panelClassName?: string;
}) {
  const [activeTabId, setActiveTabId] = useState(
    defaultTabId ?? tabs[0]?.id ?? "",
  );
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    const nextTab = tabs[nextIndex];
    if (!nextTab) {
      return;
    }

    event.preventDefault();
    setActiveTabId(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  if (!activeTab) {
    return null;
  }

  const tabListStyles =
    appearance === "pills"
      ? "flex gap-1 overflow-x-auto border-b border-slate-200 pb-3"
      : "mb-3 flex border-b border-slate-200";

  return (
    <section id={id} aria-label={ariaLabel} className={className}>
      <div
        role="tablist"
        aria-label={tabListLabel}
        className={`${tabListStyles} ${tabListClassName}`}
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTab.id;
          const appearanceStyles =
            appearance === "pills"
              ? `inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
                  isActive
                    ? "bg-violet-100 text-violet-900"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`
              : `cursor-pointer border-b-2 px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
                  isActive
                    ? "border-violet-600 text-violet-700"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`;

          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`${id}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`${id}-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTabId(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={appearanceStyles}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${id}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab.id}`}
          tabIndex={0}
          hidden={tab.id !== activeTab.id}
          className={panelClassName}
        >
          {tab.content}
        </div>
      ))}
    </section>
  );
}
