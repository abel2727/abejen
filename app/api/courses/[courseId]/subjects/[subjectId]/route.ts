import { db } from "@/lib/db";
import { getAdminInfo } from "@/utils/roles";
import * as Sentry from "@sentry/nextjs";
import { NextResponse } from "next/server";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ courseId: string; subjectId: string }> },
) {
    const { logger } = Sentry;
    const { courseId, subjectId } = await params;

    try {
        const { userId, isAdmin } = await getAdminInfo();
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_SUBJECT_ID_PATCH]: Unauthorized: User ${userId} is not an admin to update subject ${subjectId} for course ${courseId}`,
            );
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { name } = await req.json();

        if (!name || typeof name !== "string" || !name.trim()) {
            return new NextResponse("Name is required", { status: 400 });
        }

        const subject = await db.subject.update({
            where: { id: subjectId },
            data: { name: name.trim() },
        });

        logger.info(
            `[COURSE_ID_SUBJECT_ID_PATCH]: OK: Subject ${subjectId} updated successfully`,
        );
        return NextResponse.json(subject);
    } catch (error) {
        const { logger } = Sentry;
        logger.error(
            `[COURSE_ID_SUBJECT_ID_PATCH]: Internal Error: Failed to update subject ${subjectId} for course ${courseId} ${error}`,
        );
        Sentry.captureException(error);
        return new NextResponse("Internal server error", { status: 500 });
    }
}


