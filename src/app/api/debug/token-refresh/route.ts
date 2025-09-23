import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { testTokenRefresh, getUserTokens } from "@/lib/youtube";

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get current token info
    const currentTokens = await getUserTokens(userId);
    
    if (!currentTokens) {
      return NextResponse.json({ error: "No tokens found" }, { status: 404 });
    }

    // Test token refresh
    const refreshResult = await testTokenRefresh(userId);

    return NextResponse.json({
      currentTokens: {
        id: currentTokens.id,
        expiresAt: currentTokens.expiresAt,
        hasAccessToken: !!currentTokens.accessToken,
        hasRefreshToken: !!currentTokens.refreshToken,
        createdAt: currentTokens.createdAt,
        updatedAt: currentTokens.updatedAt
      },
      refreshTest: refreshResult
    });
  } catch (error) {
    console.error("Debug token refresh error:", error);
    return NextResponse.json(
      { error: "Debug failed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}