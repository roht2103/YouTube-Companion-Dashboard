import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserTokens } from "@/lib/youtube";

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tokens = await getUserTokens(userId);
    
    return NextResponse.json({ 
      connected: tokens !== null,
      hasTokens: tokens !== null 
    });
  } catch (error) {
    console.error("Error checking YouTube connection status:", error);
    // Return false instead of crashing
    return NextResponse.json({ 
      connected: false, 
      hasTokens: false,
      error: "Failed to check connection status"
    });
  }
}
