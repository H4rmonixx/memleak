"use client";

import { PagedStudySets } from "@/components/dashboard/PagedStudySets";
import { PublicStudySetPinButton } from "@/components/dashboard/PublicStudySetPinButton";
import type { DashboardStudySet } from "@/components/dashboard/types";
import { Modal } from "@/components/ui/Modal";

export function PublicStudySetLibraryModal({
  refreshKey,
  isActive,
  onClose,
  onSelect,
  zIndex,
}: {
  refreshKey: unknown;
  isActive: boolean;
  onClose: () => void;
  onSelect: (studySet: DashboardStudySet) => void;
  zIndex?: number;
}) {
  return (
    <Modal
      title="Public study set library"
      description="Pin public study sets to your dashboard while they remain owned by their creators."
      size="xl"
      closeLabel="Close library"
      isActive={isActive}
      zIndex={zIndex}
      onClose={onClose}
    >
      <PagedStudySets
        collection="library"
        refreshKey={refreshKey}
        layout="list"
        searchLabel="Search the public study set library"
        searchPlaceholder="Search sets or creators…"
        emptyMessage="There are no public study sets to display."
        onSelect={onSelect}
        renderAction={(studySet, isRefreshing) => (
          <PublicStudySetPinButton
            studySetId={studySet.id}
            isPinned={studySet.isPinned}
            isRefreshing={isRefreshing}
          />
        )}
      />
    </Modal>
  );
}
