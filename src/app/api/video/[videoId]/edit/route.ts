import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getYoutubeClientForUser } from "@/lib/youtube";
import { logEvent } from "@/lib/events";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { videoId } = await params;
    const { title, description } = await request.json();

    if (!title && !description) {
      return NextResponse.json(
        { error: "Title or description is required" },
        { status: 400 }
      );
    }

    const youtube = await getYoutubeClientForUser(userId);

    // First get current video details
    const currentVideo = await youtube.videos.list({
      part: ["snippet"],
      id: [videoId],
    });

    if (!currentVideo.data.items || currentVideo.data.items.length === 0) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const current = currentVideo.data.items[0];
    
    // Update video with new details
    const updateResponse = await youtube.videos.update({
      part: ["snippet"],
      requestBody: {
        id: videoId,
        snippet: {
          ...current.snippet,
          title: title || current.snippet?.title,
          description: description || current.snippet?.description,
          categoryId: current.snippet?.categoryId,
        },
      },
    });

    await logEvent(userId, "video_updated", {
      videoId,
      changes: {
        title: title ? { from: current.snippet?.title, to: title } : undefined,
        description: description ? { from: current.snippet?.description, to: description } : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      video: {
        id: updateResponse.data.id,
        title: updateResponse.data.snippet?.title,
        description: updateResponse.data.snippet?.description,
      },
    });
  } catch (error) {
    console.error("Error updating video:", error);
    return NextResponse.json(
      { error: "Failed to update video" },
      { status: 500 }
    );
  }
}
