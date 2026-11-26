import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

export async function PUT(
    req: Request,
    { params }: { params: Promise<{ courseId: string }> },
) {
    const { courseId } = await params
    const { logger } = Sentry

    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECTS_REORDER]: Unauthorized: User ${userId} is not an admin to reorder subjects for course ${courseId}`,
            )
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { list } = await req.json()

        for (const item of list) {
            await db.subject.update({
                where: {
                    id: item.id,
                    courseId,
                },
                data: {
                    position: item.position,
                },
            })
        }

        logger.info(
            `[COURSE_ID_SUBJECTS_REORDER]: OK: Subjects reordered successfully for course ${courseId}`,
        )
        return NextResponse.json("success", { status: 200 })
    } catch (error) {
        logger.error(
            `[COURSE_ID_SUBJECTS_REORDER]: Internal Error: Failed to reorder subjects for course ${courseId} ${error}`,
        )
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}


