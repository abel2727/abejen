import { db } from "@/lib/db";
import { getAdminInfo } from "@/utils/roles";
import * as Sentry from "@sentry/nextjs";
import { NextRequest, NextResponse } from "next/server";

const { logger } = Sentry;

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ courseId: string; subjectId: string }> },
) {
    const { courseId, subjectId } = await params;

    try {
        const { userId, isAdmin } = await getAdminInfo();
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_UNPUBLISH_PATCH]: Unauthorized: User ${userId} is not an admin to unpublish subject ${subjectId} for course ${courseId}`,
            );
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const subject = await db.subject.findUnique({
            where: { id: subjectId },
        });

        if (!subject || subject.courseId !== courseId) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_UNPUBLISH_PATCH]: Not Found: Subject ${subjectId} not found for course ${courseId}`,
            );
            return new NextResponse("Not found", { status: 404 });
        }

        const unpublishedSubject = await db.subject.update({
            where: { id: subjectId },
            data: { isPublished: false },
        });

        logger.info(
            `[COURSE_ID_SUBJECT_ID_UNPUBLISH_PATCH]: OK: Subject ${subjectId} unpublished successfully`,
        );
        return NextResponse.json(unpublishedSubject);
    } catch (error) {
        logger.error(
            `[COURSE_ID_SUBJECT_ID_UNPUBLISH_PATCH]: Internal Error: Failed to unpublish subject ${subjectId} for course ${courseId} ${error}`,
        );
        Sentry.captureException(error);
        return new NextResponse("Internal server error", { status: 500 });
    }
}


