"use client";

import { useActionState, useMemo, useState } from "react";
import { Share2, X } from "lucide-react";
import { shareStudySetAction } from "@/app/actions/study-set-shares";
import { ModalBackdrop } from "@/components/ModalBackdrop";
import { SearchInput } from "@/components/SearchInput";
import type { DashboardFriend } from "@/components/dashboard/types";
import { useEscapeKey } from "@/hooks/useEscapeKey";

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

  useEscapeKey(onClose, isActive);

  return (
    <ModalBackdrop
      className="z-[90]"
      onClose={isActive ? onClose : undefined}
      zIndex={zIndex}
    >
      <section
        role="dialog"
        aria-modal={isActive}
        inert={!isActive}
        aria-labelledby="share-study-set-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-violet-100 px-5 py-5">
          <div>
            <h2
              id="share-study-set-title"
              className="text-xl font-bold tracking-tight text-slate-950"
            >
              Share study set
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose a friend to give read access.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close sharing dialog"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-violet-700"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search friends…"
            ariaLabel="Search friends"
            labelClassName="relative mb-4 block"
            inputClassName="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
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
        </div>
      </section>
    </ModalBackdrop>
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
        <button
          type="submit"
          disabled={hasShared || pending}
          className="inline-flex min-w-28 cursor-pointer items-center justify-center gap-2 rounded-lg border border-violet-200 px-3 py-2 text-sm font-semibold text-violet-800 transition hover:border-violet-400 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500"
        >
          <Share2 aria-hidden="true" className="size-4" />
          {hasShared ? "Shared" : pending ? "Sharing…" : "Share"}
        </button>
      </form>
    </li>
  );
}
