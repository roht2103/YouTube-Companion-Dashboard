import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getYoutubeClientForUser } from "@/lib/youtube";
import { logEvent } from "@/lib/events";

export async function GET(
  request: NextRequest,
  { params }: { params: { videoId: string } }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { videoId } = params;
    const youtube = await getYoutubeClientForUser(userId);

    const response = await youtube.videos.list({
      part: ["snippet", "statistics"],
      id: [videoId],
    });

    if (!response.data.items || response.data.items.length === 0) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const video = response.data.items[0];
    
    await logEvent(userId, "video_viewed", {
      videoId,
      title: video.snippet?.title,
    });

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
  } catch (error) {
    console.error("Error fetching video:", error);
    return NextResponse.json(
      { error: "Failed to fetch video details" },
      { status: 500 }
    );
  }
}
