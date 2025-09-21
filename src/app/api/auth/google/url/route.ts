import { NextRequest, NextResponse } from "next/server";
import { generateAuthUrl } from "@/lib/youtube";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
  try {
    console.log("Getting auth URL...");
    
    const { userId } = await auth();
    console.log("User ID:", userId);
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("Environment check:", {
      hasClientId: !!process.env.GOOGLE_CLIENT_ID,
      hasClientSecret: !!process.env.GOOGLE_CLIENT_SECRET,
      hasAppUrl: !!process.env.NEXT_PUBLIC_APP_URL,
    });

    const authUrl = generateAuthUrl();
    console.log("Generated auth URL:", authUrl.substring(0, 100) + "...");
    
    return NextResponse.json({ url: authUrl });
  } catch (error) {
    console.error("Error generating auth URL:", error);
    return NextResponse.json(
      { error: "Failed to generate authorization URL", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
