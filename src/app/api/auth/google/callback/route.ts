import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { exchangeCodeForTokens, saveTokensForUser } from "@/lib/youtube";
import { ensureUserExists } from "@/lib/user";
import { logEvent } from "@/lib/events";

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