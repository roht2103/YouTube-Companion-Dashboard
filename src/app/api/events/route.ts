import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserEvents } from "@/lib/events";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const videoId = searchParams.get("videoId");

    const events = await getUserEvents(userId, limit);
    
    // Filter by videoId if provided
    const filteredEvents = videoId 
      ? events.filter(event => event.videoId === videoId)
      : events;

    return NextResponse.json({ events: filteredEvents });
  } catch (error) {
    console.error("Error fetching events:", error);
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}
