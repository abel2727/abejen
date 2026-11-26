import { db } from "@/lib/db"
import { getAdminInfo } from "@/utils/roles"
import * as Sentry from "@sentry/nextjs"
import { NextResponse } from "next/server"

export async function POST(
    req: Request,
    { params }: { params: Promise<{ courseId: string }> },
) {
    const { logger } = Sentry
    const { courseId } = await params
    const { name } = await req.json()

    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECTS_POST]: Unauthorized: User ${userId} is not an admin to create a subject for course ${courseId}`,
            )
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const lastSubject = await db.subject.findFirst({
            where: { courseId },
            orderBy: { position: "desc" },
        })

        const newPosition = lastSubject ? lastSubject.position + 1 : 1

        const subject = await db.subject.create({
            data: {
                name,
                position: newPosition,
                course: {
                    connect: { id: courseId },
                },
            },
        })

        logger.info(
            `[COURSE_ID_SUBJECTS_POST]: OK: Subject ${subject.id} created successfully for course ${courseId}`,
        )
        return NextResponse.json(subject)
    } catch (error) {
        logger.error(
            `[COURSE_ID_SUBJECTS_POST]: Internal Error: Failed to create subject for course ${courseId} ${error}`,
        )
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}


