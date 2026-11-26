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
            logger.info(`[CHAPTER_ID_RESOURCE_POST]: Unauthorized: User ${userId} is not an admin to create resources for chapter ${chapterId}`)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const resources = await db.chapterResource.createMany({
            data: values
        })

        logger.info(`[CHAPTER_ID_RESOURCE_POST]: Resources created for chapter ${chapterId}`)
        return NextResponse.json(resources)
    } catch (error) {
        logger.error(`[CHAPTER_ID_RESOURCE_POST]: Error: failed to create resources for chapter ${chapterId} ${error}`)
        Sentry.captureException(error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
