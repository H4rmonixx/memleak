"use client";

import { BookOpen, Globe2, Share2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { PagedStudySets } from "@/components/dashboard/PagedStudySets";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import { StudySetSection } from "@/components/dashboard/StudySetSection";
import type {
  DashboardStudySet,
  StudySetCollection,
} from "@/components/dashboard/types";
import type { StudySetPage } from "@/components/dashboard/useStudySetPage";
import { Button, buttonStyles } from "@/components/ui/Button";
import { studySetEditPath } from "@/lib/links";

export function StudySetCollectionTabs({
  ownedPage,
  refreshKey,
  onSelect,
  onOpenLibrary,
  onCreateSet,
}: {
  ownedPage: StudySetPage;
  refreshKey: unknown;
  onSelect: (studySet: DashboardStudySet) => void;
  onOpenLibrary: () => void;
  onCreateSet: () => void;
}) {
  const tabs: {
    id: StudySetCollection;
    label: string;
    icon: LucideIcon;
    title: string;
    description: string;
    emptyMessage: string;
    searchPlaceholder: string;
  }[] = [
    {
      id: "owned",
      label: "My sets",
      icon: BookOpen,
      title: "My study sets",
      description: "Private and public study materials you've created.",
      emptyMessage: "You haven't created any study sets yet.",
      searchPlaceholder: "Search your study sets…",
    },
    {
      id: "shared",
      label: "Shared with me",
      icon: Share2,
      title: "Shared with me",
      description: "Study materials shared with you by other users.",
      emptyMessage: "No study sets have been shared with you.",
      searchPlaceholder: "Search shared study sets…",
    },
    {
      id: "pinned",
      label: "Public",
      icon: Globe2,
      title: "Public study sets",
      description: "Study sets pinned from the public library.",
      emptyMessage: "You haven't pinned any public study sets yet.",
      searchPlaceholder: "Search public study sets…",
    },
  ];

  const tabbedContent: TabbedSectionTab[] = tabs.map((tab) => {
    const Icon = tab.icon;

    return {
      id: tab.id,
      label: (
        <span className="inline-flex items-center gap-2">
          <Icon aria-hidden="true" className="size-4" />
          {tab.label}
        </span>
      ),
      content: (
        <StudySetSection
          id={`study-sets-${tab.id}`}
          title={tab.title}
          description={tab.description}
          headerAction={
            tab.id === "pinned" ? (
              <Button onClick={onOpenLibrary}>
                <Globe2 aria-hidden="true" className="size-4" />
                Public library
              </Button>
            ) : tab.id === "owned" ? (
              <Button onClick={onCreateSet}>
                <BookOpen aria-hidden="true" className="size-4" />
                Create study set
              </Button>
            ) : undefined
          }
        >
          <PagedStudySets
            collection={tab.id}
            refreshKey={refreshKey}
            firstPage={tab.id === "owned" ? ownedPage : undefined}
            searchLabel={`Search in section: ${tab.title}`}
            searchPlaceholder={tab.searchPlaceholder}
            emptyMessage={tab.emptyMessage}
            onSelect={onSelect}
            renderAction={
              tab.id === "pinned"
                ? (studySet, isRefreshing) => (
                    <PublicStudySetPinButton
                      studySetId={studySet.id}
                      isPinned={studySet.isPinned}
                      isRefreshing={isRefreshing}
                    />
                  )
                : tab.id === "owned"
                  ? (studySet) => (
                      <Link
                        href={studySetEditPath(studySet)}
                        onClick={(event) => event.stopPropagation()}
                        className={buttonStyles({
                          variant: "accent",
                          size: "xs",
                        })}
                      >
                        Edit
                      </Link>
                    )
                  : undefined
            }
          />
        </StudySetSection>
      ),
    };
  });

  return (
    <TabbedSection
      id="study-set-collections"
      ariaLabel="Study set library"
      tabListLabel="Study set categories"
      tabs={tabbedContent}
      defaultTabId="owned"
      lazy
      appearance="pills"
      className="rounded-3xl border border-violet-100 bg-white/95 p-4 shadow-sm backdrop-blur-sm sm:p-6"
      panelClassName="pt-6 focus-visible:outline-2 focus-visible:outline-violet-700"
    />
  );
}
