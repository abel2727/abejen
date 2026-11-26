import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

export async function DELETE(req: Request, { params }: { params: Promise<{ courseId: string, chapterId: string, resourceId: string }> }) {
    const { chapterId, resourceId } = await params
    const { logger } = Sentry
    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.info(`[CHAPTER_ID_RESOURCE_DELETE]: Unauthorized: User ${userId} is not an admin to delete the resource ${resourceId}`)
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const resource = await db.chapterResource.delete({
            where: {
                chapterId,
                id: resourceId
            }
        })
        logger.info(`[CHAPTER_ID_RESOURCE_DELETE]: OK: Resource ${resourceId} deleted successfully`)
        return NextResponse.json(resource)

    } catch (error) {
        logger.error(`[CHAPTER_ID_RESOURCE_DELETE]: Internal Error: Failed to delete resource ${resourceId} ${error}`)
        Sentry.captureException(error)
        return NextResponse.json({ error: "Internal server error" }, { status: 500 })
    }
}
