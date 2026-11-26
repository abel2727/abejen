import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import Sentry from "@sentry/nextjs"

export async function POST(req: Request, { params }: { params: Promise<{ courseId: string, chapterId: string }> }) {
    const { chapterId } = await params
    const { logger } = Sentry
    try {
        const body = await req.json()

        const values = body.map((value: { url: string, name?: string }) => ({ ...value, chapterId }))

        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.info(`[CHAPTER_ID_NOTE_POST]: Unauthorized: User ${userId} is not an admin to create notes for chapter ${chapterId}`)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const notes = await db.chapterNote.createMany({
            data: values
        })

        logger.info(`[CHAPTER_ID_NOTE_POST]: Notes created for chapter ${chapterId}`)
        return NextResponse.json(notes)
    } catch (error) {
        logger.error(`[CHAPTER_ID_NOTE_POST]: Error: failed to create notes for chapter ${chapterId} ${error}`)
        Sentry.captureException(error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
