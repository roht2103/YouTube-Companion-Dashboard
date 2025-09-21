import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { exchangeCodeForTokens, saveTokensForUser } from "@/lib/youtube";
import { db } from "@/lib/db";
import { users, events } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      console.error("OAuth error:", error);
      return NextResponse.redirect(
        new URL("/dashboard?error=oauth_denied", request.url)
      );
    }

    if (!code) {
      return NextResponse.redirect(
        new URL("/dashboard?error=no_code", request.url)
      );
    }

    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code);
    
    // Ensure user exists in database
    await ensureUserExists(userId);
    
    // Save tokens for user
    await saveTokensForUser(userId, tokens);

    // Log the connection event
    await logEvent(userId, "youtube_connected", {
      scope: tokens.scope,
      connectedAt: new Date().toISOString(),
    });

    return NextResponse.redirect(
      new URL("/dashboard?success=youtube_connected", request.url)
    );
  } catch (error) {
    console.error("Error in OAuth callback:", error);
    return NextResponse.redirect(
      new URL("/dashboard?error=connection_failed", request.url)
    );
  }
}

async function ensureUserExists(clerkUserId: string) {
  try {
    const existingUser = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (existingUser.length === 0) {
      // Create user record
      await db.insert(users).values({
        clerkId: clerkUserId,
        email: "", // Will be updated later
      });
    }
  } catch (error) {
    console.error("Error ensuring user exists:", error);
    throw error;
  }
}

async function logEvent(
  clerkUserId: string,
  action: string,
  metadata: Record<string, any>
) {
  try {
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, clerkUserId))
      .limit(1);

    if (user.length > 0) {
      await db.insert(events).values({
        userId: user[0].id,
        action,
        metadata,
      });
    }
  } catch (error) {
    console.error("Error logging event:", error);
    // Don't throw - event logging shouldn't break the main flow
  }
}
