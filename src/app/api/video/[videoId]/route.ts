import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getYoutubeClientForUser } from "@/lib/youtube";
import { logEvent } from "@/lib/events";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { videoId } = await params;
    
    if (!videoId || videoId.trim().length === 0) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 });
    }
    
    // Check if user has YouTube connected
    let youtube;
    try {
      youtube = await getYoutubeClientForUser(userId);
    } catch (error) {
      console.error("YouTube client error:", error);
      
      // Check if it's a token refresh error
      if (error instanceof Error && error.message.includes("expired and could not be refreshed")) {
        return NextResponse.json({ 
          error: "YouTube connection expired", 
          message: "Your YouTube connection has expired. Please reconnect your YouTube account.",
          needsReconnection: true
        }, { status: 403 });
      }
      
      return NextResponse.json({ 
        error: "YouTube not connected", 
        message: "Please connect your YouTube account first",
        details: error instanceof Error ? error.message : "Unknown error"
      }, { status: 403 });
    }

    try {
      const response = await youtube.videos.list({
        part: ["snippet", "statistics"],
        id: [videoId],
      });

      if (!response.data.items || response.data.items.length === 0) {
        return NextResponse.json({ error: "Video not found" }, { status: 404 });
      }

      const video = response.data.items[0];
      
      // Try to log event, but don't fail if it doesn't work
      try {
        await logEvent(userId, "video_viewed", {
          videoId,
          title: video.snippet?.title,
        });
      } catch (logError) {
        console.error("Failed to log event:", logError);
        // Continue anyway - logging failure shouldn't break the main flow
      }

      return NextResponse.json({
        id: video.id,
        title: video.snippet?.title,
        description: video.snippet?.description,
        thumbnails: video.snippet?.thumbnails,
        publishedAt: video.snippet?.publishedAt,
        viewCount: video.statistics?.viewCount,
        likeCount: video.statistics?.likeCount,
        commentCount: video.statistics?.commentCount,
      });
    } catch (youtubeError) {
      console.error("YouTube API error:", youtubeError);
      return NextResponse.json({ 
        error: "Failed to fetch video from YouTube",
        details: youtubeError instanceof Error ? youtubeError.message : "Unknown YouTube API error"
      }, { status: 500 });
    }
  } catch (error) {
    console.error("Error fetching video:", error);
    return NextResponse.json(
      { error: "Failed to fetch video details", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
