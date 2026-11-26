import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

// NOTE: This route is now the generic course-level chapter creator and is not used
// directly by the new UI. Subject-scoped chapter creation lives under
// /api/courses/[courseId]/subjects/[subjectId]/chapters (added separately).

export async function POST(req: Request, { params }: { params: Promise<{ courseId: string; subjectId?: string }> }) {
    const { logger } = Sentry
    const { courseId, subjectId } = await params
    const { title } = await req.json()
    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.warn(`[COURSE_ID_CHAPTERS_POST]: Unauthorized: User ${userId} is not an admin to create a chapter for course ${courseId}`)
            return new NextResponse("Unauthorized", { status: 401 })
        }

        if (!subjectId) {
            logger.warn(`[COURSE_ID_CHAPTERS_POST]: Missing subjectId when creating chapter for course ${courseId}`)
            return new NextResponse("Subject is required", { status: 400 })
        }

        const lastChapter = await db.chapter.findFirst({
            where: {
                subjectId,
            },
            orderBy: {
                position: "desc"
            }
        })
        const newPosition = lastChapter ? lastChapter.position + 1 : 1
        const chapter = await db.chapter.create({
            data: {
                title,
                subject: {
                    connect: {
                        id: subjectId,
                    }
                },
                position: newPosition,
            }
        })
        logger.info(`[COURSE_ID_CHAPTERS_POST]: OK: Chapter ${chapter.id} created successfully`)
        return NextResponse.json(chapter)
    } catch (error) {
        logger.error(`[COURSE_ID_CHAPTERS_POST]: Internal Error: Failed to create chapter for course ${courseId} ${error}`)
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}