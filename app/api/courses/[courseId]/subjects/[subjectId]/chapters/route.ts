import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

export async function POST(
    req: Request,
    { params }: { params: Promise<{ courseId: string; subjectId: string }> },
) {
    const { logger } = Sentry
    const { courseId, subjectId } = await params
    const { title } = await req.json()

    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_CHAPTERS_POST]: Unauthorized: User ${userId} is not an admin to create a chapter for subject ${subjectId} in course ${courseId}`,
            )
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const lastChapter = await db.chapter.findFirst({
            where: { subjectId },
            orderBy: { position: "desc" },
        })

        const newPosition = lastChapter ? lastChapter.position + 1 : 1

        const chapter = await db.chapter.create({
            data: {
                title,
                position: newPosition,
                subject: {
                    connect: { id: subjectId },
                },
            },
        })

        logger.info(
            `[COURSE_ID_SUBJECT_ID_CHAPTERS_POST]: OK: Chapter ${chapter.id} created successfully for subject ${subjectId} in course ${courseId}`,
        )
        return NextResponse.json(chapter)
    } catch (error) {
        logger.error(
            `[COURSE_ID_SUBJECT_ID_CHAPTERS_POST]: Internal Error: Failed to create chapter for subject ${subjectId} in course ${courseId} ${error}`,
        )
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}


