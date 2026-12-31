"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export type TabbedSectionTab = {
  id: string;
  label: ReactNode;
  content: ReactNode;
};

type IndicatorPosition = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export function TabbedSection({
  id,
  ariaLabel,
  tabListLabel = ariaLabel,
  tabs,
  defaultTabId,
  appearance = "pills",
  lazy = false,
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
  /** Renders the content of a tab only once it has been opened. */
  lazy?: boolean;
  className?: string;
  tabListClassName?: string;
  panelClassName?: string;
}) {
  const [activeTabId, setActiveTabId] = useState(
    defaultTabId ?? tabs[0]?.id ?? "",
  );
  const [openedTabIds, setOpenedTabIds] = useState([activeTabId]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  const activeTabIndex = tabs.findIndex((tab) => tab.id === activeTab?.id);
  // Null until measured; the active tab then draws its own highlight.
  const [indicator, setIndicator] = useState<IndicatorPosition | null>(null);

  useEffect(() => {
    // Also runs right after observing, so it covers tab changes and resizes.
    const observer = new ResizeObserver(() => {
      const tab = tabRefs.current[activeTabIndex];
      if (tab) {
        setIndicator({
          left: tab.offsetLeft,
          top: tab.offsetTop,
          width: tab.offsetWidth,
          height: tab.offsetHeight,
        });
      }
    });

    for (const tab of tabRefs.current) {
      if (tab) {
        observer.observe(tab);
      }
    }

    return () => observer.disconnect();
  }, [activeTabIndex, tabs.length]);

  function openTab(tabId: string) {
    setActiveTabId(tabId);
    setOpenedTabIds((ids) => (ids.includes(tabId) ? ids : [...ids, tabId]));
  }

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
    openTab(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  }

  if (!activeTab) {
    return null;
  }

  const tabListStyles =
    appearance === "pills"
      ? "relative flex gap-1 overflow-x-auto border-b border-slate-200 pb-3"
      : "relative mb-3 flex border-b border-slate-200";
  const highlightStyles =
    appearance === "pills" ? "bg-violet-100" : "border-violet-600";

  return (
    <section id={id} aria-label={ariaLabel} className={className}>
      <div
        role="tablist"
        aria-label={tabListLabel}
        className={`${tabListStyles} ${tabListClassName}`}
      >
        {indicator && (
          <span
            aria-hidden="true"
            style={indicator}
            className={`pointer-events-none absolute transition-[left,top,width,height] duration-300 ease-out motion-reduce:transition-none ${highlightStyles} ${
              appearance === "pills" ? "rounded-xl" : "border-b-2"
            }`}
          />
        )}
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTab.id;
          const activeHighlight = indicator ? "" : highlightStyles;
          const appearanceStyles =
            appearance === "pills"
              ? `relative inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
                  isActive
                    ? `${activeHighlight} text-violet-900`
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`
              : `relative cursor-pointer border-b-2 px-4 py-2 text-sm font-medium transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${
                  isActive
                    ? `${activeHighlight || "border-transparent"} text-violet-700`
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
              onClick={() => openTab(tab.id)}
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
          {(!lazy || openedTabIds.includes(tab.id)) && tab.content}
        </div>
      ))}
    </section>
  );
}
