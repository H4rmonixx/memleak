import "server-only";

import type { DashboardFriend } from "@/components/dashboard/types";
import { db } from "@/prisma/db";

export function canonicalFriendshipPair(
  firstUserId: number,
  secondUserId: number,
) {
  return {
    userId: Math.min(firstUserId, secondUserId),
    friendId: Math.max(firstUserId, secondUserId),
  };
}

export async function listFriends(userId: number): Promise<DashboardFriend[]> {
  const [initiated, received] = await Promise.all([
    db.orm.public.Friendship.where({ userId })
      .include("friend", (friend) => friend.select("id", "name"))
      .all(),
    db.orm.public.Friendship.where({ friendId: userId })
      .include("user", (friend) => friend.select("id", "name"))
      .all(),
  ]);

  return [
    ...initiated.map(({ friend }) => friend),
    ...received.map(({ user }) => user),
  ]
    .filter((friend): friend is DashboardFriend => friend !== null)
    .sort((first, second) =>
      (first.name ?? "").localeCompare(second.name ?? "", "en-US"),
    );
}

export async function removeFriendshipAndShares(
  userId: number,
  otherUserId: number,
) {
  if (userId === otherUserId) {
    return false;
  }

  const pair = canonicalFriendshipPair(userId, otherUserId);

  return db.transaction(async (tx) => {
    const friendship = await tx.orm.public.Friendship
      .where(pair)
      .select("userId")
      .forUpdate()
      .first();
    if (!friendship) {
      return false;
    }

    const [userSets, otherUserSets] = await Promise.all([
      tx.orm.public.StudySet.where({ ownerId: userId })
        .select("id")
        .all(),
      tx.orm.public.StudySet.where({ ownerId: otherUserId })
        .select("id")
        .all(),
    ]);

    for (const studySet of userSets) {
      await tx.orm.public.StudySetShare.where({
        studySetId: studySet.id,
        userId: otherUserId,
      }).deleteFirst();
    }

    for (const studySet of otherUserSets) {
      await tx.orm.public.StudySetShare.where({
        studySetId: studySet.id,
        userId,
      }).deleteFirst();
    }

    await tx.orm.public.Friendship.where(pair).deleteFirst();
    return true;
  });
}
