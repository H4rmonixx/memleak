"use server";

import { revalidatePath } from "next/cache";
import { ownedStudySetQuery } from "@/lib/authorization/study-sets";
import {
  canonicalFriendshipPair,
  removeFriendshipAndShares,
} from "@/lib/friends/friendships";
import { requireCurrentUser } from "@/lib/auth/session";
import { parseDatabaseId } from "@/lib/parseDatabaseId";
import { db } from "@/prisma/db";

export type FriendActionState = {
  error: string | null;
  message: string | null;
};

const initialState: FriendActionState = { error: null, message: null };

export async function shareStudySetAction(
  _previousState: FriendActionState,
  formData: FormData,
): Promise<FriendActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  const friendId = parseDatabaseId(formData.get("friendId"));

  if (studySetId === null || friendId === null) {
    return { error: "Invalid study set or friend.", message: null };
  }

  const ownedSet = await ownedStudySetQuery(user.id, studySetId)
    .select("id")
    .first();
  if (!ownedSet) {
    return {
      error: "Study set not found or you do not own it.",
      message: null,
    };
  }

  if (user.id === friendId) {
    return { error: "You cannot share a study set with yourself.", message: null };
  }

  const result = await db.transaction(async (tx) => {
    const friendship = await tx.orm.public.Friendship
      .where(canonicalFriendshipPair(user.id, friendId))
      .select("userId")
      .forUpdate()
      .first();

    if (!friendship) {
      return "not-friends";
    }

    const existingShare = await tx.orm.public.StudySetShare.where({
      studySetId,
      userId: friendId,
    })
      .select("studySetId")
      .first();

    // Already shared, e.g. in another tab: just show it.
    if (!existingShare) {
      await tx.orm.public.StudySetShare.create({
        studySetId,
        userId: friendId,
        permission: "read",
      });
    }

    return "shared";
  });

  if (result === "not-friends") {
    return {
      error: "You can only share study sets with your friends.",
      message: null,
    };
  }

  revalidatePath("/dashboard");
  return { error: null, message: "Study set shared." };
}

/** Takes the access back; the other user's sessions and progress are kept. */
export async function stopSharingStudySetAction(
  _previousState: FriendActionState,
  formData: FormData,
): Promise<FriendActionState> {
  const user = await requireCurrentUser();
  const studySetId = parseDatabaseId(formData.get("studySetId"));
  const friendId = parseDatabaseId(formData.get("friendId"));

  if (studySetId === null || friendId === null) {
    return { error: "Invalid study set or friend.", message: null };
  }

  const ownedSet = await ownedStudySetQuery(user.id, studySetId)
    .select("id")
    .first();
  if (!ownedSet) {
    return {
      error: "Study set not found or you do not own it.",
      message: null,
    };
  }

  await db.orm.public.StudySetShare
    .where({ studySetId, userId: friendId })
    .deleteFirst();

  revalidatePath("/dashboard");
  return { error: null, message: "Sharing stopped." };
}

export async function removeFriendshipAction(
  _previousState: FriendActionState,
  formData: FormData,
): Promise<FriendActionState> {
  const user = await requireCurrentUser();
  const friendId = parseDatabaseId(formData.get("friendId"));

  if (friendId === null || friendId === user.id) {
    return { error: "Invalid friend.", message: null };
  }

  const removed = await removeFriendshipAndShares(user.id, friendId);
  if (!removed) {
    return { error: "Friendship not found.", message: null };
  }

  revalidatePath("/dashboard");
  revalidatePath("/colleagues");
  return { ...initialState, message: "Friendship removed." };
}
