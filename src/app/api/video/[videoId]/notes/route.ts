import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { notes, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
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

    // Get user
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, userId))
      .limit(1);

    if (user.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get notes for this video and user
    const videoNotes = await db
      .select()
      .from(notes)
      .where(and(
        eq(notes.userId, user[0].id),
        eq(notes.videoId, videoId)
      ))
      .orderBy(notes.createdAt);

    return NextResponse.json({ notes: videoNotes });
  } catch (error) {
    console.error("Error fetching notes:", error);
    return NextResponse.json(
      { error: "Failed to fetch notes" },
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
    const { content } = await request.json();

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Note content is required" },
        { status: 400 }
      );
    }

    // Get user
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, userId))
      .limit(1);

    if (user.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Create note
    const newNote = await db
      .insert(notes)
      .values({
        userId: user[0].id,
        videoId,
        content: content.trim(),
      })
      .returning();

    await logEvent(userId, "note_created", {
      videoId,
      noteId: newNote[0].id,
      contentLength: content.trim().length,
    });

    return NextResponse.json({
      success: true,
      note: newNote[0],
    });
  } catch (error) {
    console.error("Error creating note:", error);
    return NextResponse.json(
      { error: "Failed to create note" },
      { status: 500 }
    );
  }
}
