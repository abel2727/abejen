import { db } from "@/lib/db";
import { getAdminInfo } from "@/utils/roles";
import * as Sentry from "@sentry/nextjs";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ courseId: string; subjectId: string }> },
) {
    const { userId, isAdmin } = await getAdminInfo();
    const { logger } = Sentry;
    const { courseId, subjectId } = await params;

    try {
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_PUBLISH_PATCH]: Unauthorized: User ${userId} is not an admin to publish subject ${subjectId} for course ${courseId}`,
            );
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const subject = await db.subject.findUnique({
            where: { id: subjectId },
            include: {
                course: true,
            },
        });

        if (!subject || subject.courseId !== courseId) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_PUBLISH_PATCH]: Not Found: Subject ${subjectId} not found for course ${courseId}`,
            );
            return new NextResponse("Not found", { status: 404 });
        }

        const publishedSubject = await db.subject.update({
            where: { id: subjectId },
            data: { isPublished: true },
        });

        logger.info(
            `[COURSE_ID_SUBJECT_ID_PUBLISH_PATCH]: OK: Subject ${subjectId} published successfully`,
        );
        return NextResponse.json(publishedSubject);
    } catch (error) {
        logger.error(
            `[COURSE_ID_SUBJECT_ID_PUBLISH_PATCH]: Internal Error: Failed to publish subject ${subjectId} for course ${courseId} ${error}`,
        );
        Sentry.captureException(error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}


