import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getYoutubeClientForUser } from "@/lib/youtube";
import { logEvent } from "@/lib/events";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { commentId } = await params;
    const { text } = await request.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Reply text is required" },
        { status: 400 }
      );
    }

    const youtube = await getYoutubeClientForUser(userId);

    const response = await youtube.comments.insert({
      part: ["snippet"],
      requestBody: {
        snippet: {
          parentId: commentId,
          textOriginal: text.trim(),
        },
      },
    });

    await logEvent(userId, "comment_reply_posted", {
      parentCommentId: commentId,
      replyId: response.data.id,
      textLength: text.trim().length,
    });

    return NextResponse.json({
      success: true,
      reply: {
        id: response.data.id,
        text: response.data.snippet?.textDisplay,
        author: response.data.snippet?.authorDisplayName,
        publishedAt: response.data.snippet?.publishedAt,
        likeCount: response.data.snippet?.likeCount,
      },
    });
  } catch (error) {
    console.error("Error posting reply:", error);
    return NextResponse.json(
      { error: "Failed to post reply" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ commentId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { commentId } = await params;
    const youtube = await getYoutubeClientForUser(userId);

    await youtube.comments.delete({
      id: commentId,
    });

    await logEvent(userId, "comment_deleted", {
      commentId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { error: "Failed to delete comment" },
      { status: 500 }
    );
  }
}
