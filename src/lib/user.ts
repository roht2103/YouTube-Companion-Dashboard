import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { currentUser } from "@clerk/nextjs/server";

export async function ensureUserExists(clerkUserId: string) {
  try {
    // Check if user already exists
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (existingUser.length > 0) {
      return existingUser[0];
    }

    // Get user details from Clerk
    const clerkUser = await currentUser();
    
    if (!clerkUser) {
      throw new Error("Failed to get user details from Clerk");
    }

    // Create new user - use ON CONFLICT to handle race conditions
    try {
      const newUser = await db
        .insert(users)
        .values({
          clerkId: clerkUserId,
          email: clerkUser.emailAddresses[0]?.emailAddress || "",
          firstName: clerkUser.firstName || "",
          lastName: clerkUser.lastName || "",
        })
        .returning();

      return newUser[0];
    } catch (insertError: any) {
      // If we get a duplicate key error, just fetch the existing user
      if (insertError.code === '23505') {
        const existingUser = await db
          .select()
          .from(users)
          .where(eq(users.clerkId, clerkUserId))
          .limit(1);
        
        if (existingUser.length > 0) {
          return existingUser[0];
        }
      }
      throw insertError;
    }
  } catch (error) {
    console.error("Error ensuring user exists:", error);
    throw new Error("Failed to create or find user");
  }
}

export async function getUserByClerkId(clerkUserId: string) {
  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    return user.length > 0 ? user[0] : null;
  } catch (error) {
    console.error("Error getting user:", error);
    return null;
  }
}
