"use client";

import { useActionState, useMemo, useState } from "react";
import { Eye, Share2, UserX } from "lucide-react";
import {
  shareStudySetAction,
  stopSharingStudySetAction,
  type FriendActionState,
} from "@/app/actions/study-set-shares";
import { ConfirmationModal } from "@/components/ConfirmationModal";
import { LogoTile } from "@/components/LogoTile";
import { SearchInput } from "@/components/SearchInput";
import { countNoun } from "@/components/dashboard/countNoun";
import type {
  DashboardFriend,
  DashboardStudySet,
} from "@/components/dashboard/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const initialState: FriendActionState = { error: null, message: null };

function friendName(friend: DashboardFriend) {
  return friend.name || `User ${friend.id}`;
}

export function ShareStudySetModal({
  studySet,
  friends,
  isRefreshing,
  isActive,
  onClose,
  zIndex,
}: {
  studySet: DashboardStudySet;
  friends: DashboardFriend[];
  /** The set is loading again after a change. */
  isRefreshing: boolean;
  isActive: boolean;
  onClose: () => void;
  zIndex?: number;
}) {
  const [query, setQuery] = useState("");
  const filteredFriends = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
    return friends.filter((friend) =>
      friendName(friend).toLocaleLowerCase("en-US").includes(normalizedQuery),
    );
  }, [friends, query]);
  const sharedCount = friends.filter(({ id }) =>
    studySet.sharedWithUserIds.includes(id),
  ).length;

  return (
    <Modal
      title="Share study set"
      description={<span className="wrap-anywhere">{studySet.title}</span>}
      closeLabel="Close sharing dialog"
      isActive={isActive}
      zIndex={zIndex}
      onClose={onClose}
    >
      {friends.length > 0 && (
        <>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search friends…"
            ariaLabel="Search friends"
          />
          <p aria-live="polite" className="mt-4 mb-2 text-sm text-slate-500">
            {sharedCount > 0
              ? `Shared with ${sharedCount} of ${friends.length} ${countNoun(friends.length, "friend", "friends")}`
              : "Not shared with any friends yet"}
          </p>
        </>
      )}

      {filteredFriends.length ? (
        <ul className="space-y-2">
          {filteredFriends.map((friend) => (
            <FriendRow
              key={friend.id}
              studySet={studySet}
              friend={friend}
              isShared={studySet.sharedWithUserIds.includes(friend.id)}
              isRefreshing={isRefreshing}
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
  studySet,
  friend,
  isShared,
  isRefreshing,
}: {
  studySet: DashboardStudySet;
  friend: DashboardFriend;
  isShared: boolean;
  isRefreshing: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [shareState, shareAction, sharing] = useActionState(
    shareStudySetAction,
    initialState,
  );
  const [stopState, stopAction, stopping] = useActionState(
    async (previousState: FriendActionState, formData: FormData) => {
      const result = await stopSharingStudySetAction(previousState, formData);
      if (!result.error) {
        setConfirming(false);
      }
      return result;
    },
    initialState,
  );
  const name = friendName(friend);
  // After saving, isShared is old until the set loads again.
  const isSettling =
    isRefreshing && Boolean(shareState.message || stopState.message);

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <LogoTile>{name.charAt(0).toUpperCase()}</LogoTile>
        <div className="min-w-0">
          <p className="text-sm font-semibold wrap-anywhere text-slate-900">
            {name}
          </p>
          {isShared && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-emerald-700">
              <Eye aria-hidden="true" className="size-3.5" />
              Can view
            </p>
          )}
          {shareState.error && !isShared && (
            <p role="alert" className="mt-0.5 text-xs text-rose-700">
              {shareState.error}
            </p>
          )}
        </div>
      </div>

      <form action={isShared ? stopAction : shareAction} className="shrink-0">
        <input type="hidden" name="studySetId" value={studySet.id} />
        <input type="hidden" name="friendId" value={friend.id} />
        {isShared ? (
          <Button
            key="stop"
            variant="dangerOutline"
            size="sm"
            aria-label={`Stop sharing with ${name}`}
            disabled={isSettling}
            onClick={() => setConfirming(true)}
            className="min-w-36"
          >
            <UserX aria-hidden="true" className="size-4" />
            Stop sharing
          </Button>
        ) : (
          <Button
            key="share"
            type="submit"
            size="sm"
            aria-label={`Share with ${name}`}
            disabled={sharing || isSettling}
            className="min-w-36"
          >
            <Share2 aria-hidden="true" className="size-4" />
            {sharing || isSettling ? "Sharing…" : "Share"}
          </Button>
        )}
        {confirming && isShared && (
          <ConfirmationModal
            title={`Stop sharing with ${name}?`}
            description={
              studySet.isPublic
                ? "The set will no longer be shared with them, but it is public, so they can still find it in the library."
                : "They will lose access to this set. Their progress is kept in case you share it again."
            }
            confirmLabel="Yes, stop sharing"
            cancelLabel="No, keep sharing"
            confirmButtonType="submit"
            isPending={stopping}
            error={stopState.error}
            variant="danger"
            onCancel={() => setConfirming(false)}
          />
        )}
      </form>
    </li>
  );
}
