import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { notes, users } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { logEvent } from "@/lib/events";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ noteId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { noteId } = await params;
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

    // Update note (only if it belongs to the user)
    const updatedNote = await db
      .update(notes)
      .set({
        content: content.trim(),
        updatedAt: new Date(),
      })
      .where(and(
        eq(notes.id, noteId),
        eq(notes.userId, user[0].id)
      ))
      .returning();

    if (updatedNote.length === 0) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    await logEvent(userId, "note_updated", {
      noteId,
      videoId: updatedNote[0].videoId,
      contentLength: content.trim().length,
    });

    return NextResponse.json({
      success: true,
      note: updatedNote[0],
    });
  } catch (error) {
    console.error("Error updating note:", error);
    return NextResponse.json(
      { error: "Failed to update note" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ noteId: string }> }
) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { noteId } = await params;

    // Get user
    const user = await db
      .select()
      .from(users)
      .where(eq(users.clerkId, userId))
      .limit(1);

    if (user.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get note before deleting for logging
    const noteToDelete = await db
      .select()
      .from(notes)
      .where(and(
        eq(notes.id, noteId),
        eq(notes.userId, user[0].id)
      ))
      .limit(1);

    if (noteToDelete.length === 0) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }

    // Delete note
    await db
      .delete(notes)
      .where(and(
        eq(notes.id, noteId),
        eq(notes.userId, user[0].id)
      ));

    await logEvent(userId, "note_deleted", {
      noteId,
      videoId: noteToDelete[0].videoId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting note:", error);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}
