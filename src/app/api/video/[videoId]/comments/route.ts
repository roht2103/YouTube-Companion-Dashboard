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
    const { searchParams } = new URL(request.url);
    const pageToken = searchParams.get("pageToken");
    const maxResults = parseInt(searchParams.get("maxResults") || "20");
    const parentId = searchParams.get("parentId");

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

    // If parentId is provided, fetch replies for that specific comment
    if (parentId) {
      const response = await youtube.comments.list({
        part: ["snippet"],
        parentId,
        maxResults,
        pageToken: pageToken || undefined,
      });

      const replies = response.data.items?.map((reply) => ({
        id: reply.id,
        text: reply.snippet?.textDisplay,
        author: reply.snippet?.authorDisplayName,
        authorProfileImage: reply.snippet?.authorProfileImageUrl,
        publishedAt: reply.snippet?.publishedAt,
        likeCount: reply.snippet?.likeCount,
      })) || [];

      return NextResponse.json({
        replies,
        nextPageToken: response.data.nextPageToken,
      });
    }

    const response = await youtube.commentThreads.list({
      part: ["snippet", "replies"],
      videoId,
      maxResults,
      pageToken: pageToken || undefined,
      order: "time",
    });

    await logEvent(userId, "comments_viewed", {
      videoId,
      commentCount: response.data.items?.length || 0,
    });

    const comments = response.data.items?.map((thread) => ({
      id: thread.id,
      text: thread.snippet?.topLevelComment?.snippet?.textDisplay,
      author: thread.snippet?.topLevelComment?.snippet?.authorDisplayName,
      authorProfileImage: thread.snippet?.topLevelComment?.snippet?.authorProfileImageUrl,
      publishedAt: thread.snippet?.topLevelComment?.snippet?.publishedAt,
      likeCount: thread.snippet?.topLevelComment?.snippet?.likeCount,
      replyCount: thread.snippet?.totalReplyCount,
      replies: thread.replies?.comments?.map((reply) => ({
        id: reply.id,
        text: reply.snippet?.textDisplay,
        author: reply.snippet?.authorDisplayName,
        authorProfileImage: reply.snippet?.authorProfileImageUrl,
        publishedAt: reply.snippet?.publishedAt,
        likeCount: reply.snippet?.likeCount,
      })) || [],
    })) || [];

    return NextResponse.json({
      comments,
      nextPageToken: response.data.nextPageToken,
    });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json(
      { error: "Failed to fetch comments" },
      { status: 500 }
    );
  }
}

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
    const { text } = await request.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Comment text is required" },
        { status: 400 }
      );
    }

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

    const response = await youtube.commentThreads.insert({
      part: ["snippet"],
      requestBody: {
        snippet: {
          videoId,
          topLevelComment: {
            snippet: {
              textOriginal: text.trim(),
            },
          },
        },
      },
    });

    if(response){
      console.log("Comment posted:", response.data);
    }

    await logEvent(userId, "comment_posted", {
      videoId,
      commentId: response.data.id,
      textLength: text.trim().length,
    });

    const comment = response.data.snippet?.topLevelComment;
    
    return NextResponse.json({
      success: true,
      comment: {
        id: response.data.id,
        text: comment?.snippet?.textDisplay,
        author: comment?.snippet?.authorDisplayName,
        publishedAt: comment?.snippet?.publishedAt,
        likeCount: comment?.snippet?.likeCount,
      },
    });
  } catch (error) {
    console.error("Error posting comment:", error);
    return NextResponse.json(
      { error: "Failed to post comment" },
      { status: 500 }
    );
  }
}


export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { commentId } = await request.json();
    const { videoId } = await params;
    
    if (!commentId) {
      return NextResponse.json({ error: "Comment ID is required" }, { status: 400 });
    }

    let youtube;
    try {
      youtube = await getYoutubeClientForUser(userId);
    } catch (error) {
      console.error("YouTube client error:", error);
      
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

    console.log("Request received to delete comment:", commentId);
    
    await youtube.comments.delete({
      id: commentId,
    });

    console.log("Comment deleted successfully");

    await logEvent(userId, "comment_deleted", {
      videoId,
      commentId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { error: "Failed to delete comment", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { videoId } = await params;
    const { text, parentId } = await request.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "Reply text is required" },
        { status: 400 }
      );
    }

    if (!parentId) {
      return NextResponse.json(
        { error: "Parent comment ID is required" },
        { status: 400 }
      );
    }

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

    // Insert reply to existing comment thread
    const response = await youtube.comments.insert({
      part: ["snippet"],
      requestBody: {
        snippet: {
          parentId,
          textOriginal: text.trim(),
        },
      },
    });

    if (response) {
      console.log("Reply posted:", response.data);
    }

    await logEvent(userId, "comment_reply_posted", {
      videoId,
      parentCommentId: parentId,
      replyCommentId: response.data.id,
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
        parentId: response.data.snippet?.parentId,
      },
    });
  } catch (error) {
    console.error("Error posting reply:", error);
    return NextResponse.json(
      { error: "Failed to post reply", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}