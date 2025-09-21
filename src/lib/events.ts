import { db } from "@/lib/db";
import { users, events } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { ensureUserExists } from "@/lib/user";

export async function logEvent(
  clerkUserId: string,
  action: string,
  metadata?: Record<string, any>,
  videoId?: string
) {
  try {
    // Ensure user exists in databasehttps://open.spotify.com/user/31kmnrg3z5k3btphvbcnk2eysjmm/collection
    const user = await ensureUserExists(clerkUserId);

    await db.insert(events).values({
      userId: user.id,
      action,
      videoId,
      metadata,
    });
  } catch (error) {
    console.error("Error logging event:", error);
    // Don't throw - event logging shouldn't break the main flow
  }
}

export async function getUserEvents(clerkUserId: string, limit = 50) {
  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (user.length === 0) {
      return [];
    }

    const userEvents = await db
      .select()
      .from(events)
      .where(eq(events.userId, user[0].id))
      .orderBy(desc(events.createdAt))
      .limit(limit);

    return userEvents;
  } catch (error) {
    console.error("Error fetching user events:", error);
    return [];
  }
}
