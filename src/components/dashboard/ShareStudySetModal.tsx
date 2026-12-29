"use client";

import { useActionState, useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import { shareStudySetAction } from "@/app/actions/study-set-shares";
import { SearchInput } from "@/components/SearchInput";
import type { DashboardFriend } from "@/components/dashboard/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export function ShareStudySetModal({
  studySetId,
  friends,
  sharedUserIds,
  isActive,
  onClose,
  zIndex,
}: {
  studySetId: number;
  friends: DashboardFriend[];
  sharedUserIds: number[];
  isActive: boolean;
  onClose: () => void;
  zIndex?: number;
}) {
  const [query, setQuery] = useState("");
  const filteredFriends = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
    if (!normalizedQuery) {
      return friends;
    }

    return friends.filter((friend) =>
      (friend.name ?? `User ${friend.id}`)
        .toLocaleLowerCase("en-US")
        .includes(normalizedQuery),
    );
  }, [friends, query]);

  return (
    <Modal
      title="Share study set"
      description="Choose a friend to give read access."
      closeLabel="Close sharing dialog"
      isActive={isActive}
      zIndex={zIndex}
      onClose={onClose}
    >
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search friends…"
        ariaLabel="Search friends"
        className="mb-4"
      />

      {filteredFriends.length ? (
        <ul className="divide-y divide-slate-100">
          {filteredFriends.map((friend) => (
            <FriendRow
              key={friend.id}
              studySetId={studySetId}
              friend={friend}
              isShared={sharedUserIds.includes(friend.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600">
          {friends.length
            ? "No friends match your search."
            : "You do not have any friends yet."}
        </p>
      )}
    </Modal>
  );
}

function FriendRow({
  studySetId,
  friend,
  isShared,
}: {
  studySetId: number;
  friend: DashboardFriend;
  isShared: boolean;
}) {
  const [state, formAction, pending] = useActionState(shareStudySetAction, {
    error: null,
    message: null,
  });
  const hasShared = isShared || state.message === "Study set shared.";

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900">
          {friend.name || `User ${friend.id}`}
        </p>
        {state.error && (
          <p role="alert" className="mt-1 text-xs text-red-700">
            {state.error}
          </p>
        )}
      </div>
      <form action={formAction}>
        <input type="hidden" name="studySetId" value={studySetId} />
        <input type="hidden" name="friendId" value={friend.id} />
        <Button
          type="submit"
          variant="accent"
          size="sm"
          disabled={hasShared || pending}
          className="min-w-28"
        >
          <Share2 aria-hidden="true" className="size-4" />
          {hasShared ? "Shared" : pending ? "Sharing…" : "Share"}
        </Button>
      </form>
    </li>
  );
}
