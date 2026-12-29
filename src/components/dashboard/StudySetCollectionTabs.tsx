"use client";

import { BookOpen, Globe2, Share2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { TabbedSection, type TabbedSectionTab } from "@/components/TabbedSection";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import { StudySetSection } from "@/components/dashboard/StudySetSection";
import type { DashboardStudySet } from "@/components/dashboard/types";
import { Button, buttonStyles } from "@/components/ui/Button";

type CollectionTab = "owned" | "shared" | "public";

export function StudySetCollectionTabs({
  ownedSets,
  sharedSets,
  pinnedPublicSets,
  onSelect,
  onOpenLibrary,
  onCreateSet,
}: {
  ownedSets: DashboardStudySet[];
  sharedSets: DashboardStudySet[];
  pinnedPublicSets: DashboardStudySet[];
  onSelect: (studySet: DashboardStudySet) => void;
  onOpenLibrary: () => void;
  onCreateSet: () => void;
}) {
  const tabs: {
    id: CollectionTab;
    label: string;
    icon: LucideIcon;
    title: string;
    description: string;
    sets: DashboardStudySet[];
    emptyMessage: string;
    searchPlaceholder: string;
  }[] = [
    {
      id: "owned",
      label: "My sets",
      icon: BookOpen,
      title: "My study sets",
      description: "Private and public study materials you've created.",
      sets: ownedSets,
      emptyMessage: "You haven't created any study sets yet.",
      searchPlaceholder: "Search your study sets…",
    },
    {
      id: "shared",
      label: "Shared with me",
      icon: Share2,
      title: "Shared with me",
      description: "Study materials shared with you by other users.",
      sets: sharedSets,
      emptyMessage: "No study sets have been shared with you.",
      searchPlaceholder: "Search shared study sets…",
    },
    {
      id: "public",
      label: "Public",
      icon: Globe2,
      title: "Public study sets",
      description: "Study sets pinned from the public library.",
      sets: pinnedPublicSets,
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
          sets={tab.sets}
          onSelect={onSelect}
          emptyMessage={tab.emptyMessage}
          searchPlaceholder={tab.searchPlaceholder}
          headerAction={
            tab.id === "public" ? (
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
          renderAction={
            tab.id === "public"
              ? (studySet) => (
                  <PublicStudySetPinButton
                    studySetId={studySet.id}
                    isPinned
                  />
                )
              : tab.id === "owned"
                ? (studySet) => (
                    <Link
                      href={`/sets/${studySet.id}/edit`}
                      onClick={(event) => event.stopPropagation()}
                      className={buttonStyles({ variant: "accent", size: "xs" })}
                    >
                      Edit
                    </Link>
                  )
                : undefined
          }
        />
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
      appearance="pills"
      className="rounded-3xl border border-violet-100 bg-white/95 p-4 shadow-sm backdrop-blur-sm sm:p-6"
      panelClassName="pt-6 focus-visible:outline-2 focus-visible:outline-violet-700"
    />
  );
}
