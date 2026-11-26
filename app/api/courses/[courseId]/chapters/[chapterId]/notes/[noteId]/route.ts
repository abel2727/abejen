import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

export async function DELETE(req: Request, { params }: { params: Promise<{ courseId: string, chapterId: string, noteId: string }> }) {
    const { chapterId, noteId } = await params
    const { logger } = Sentry
    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.info(`[CHAPTER_ID_NOTE_DELETE]: Unauthorized: User ${userId} is not an admin to delete the note ${noteId}`)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const note = await db.chapterNote.delete({
            where: {
                chapterId,
                id: noteId
            }
        })
        logger.info(`[CHAPTER_ID_NOTE_DELETE]: OK: Note ${noteId} deleted successfully`)
        return NextResponse.json(note)

    } catch (error) {
        logger.error(`[CHAPTER_ID_NOTE_DELETE]: Internal Error: Failed to delete note ${noteId} ${error}`)
        Sentry.captureException(error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
