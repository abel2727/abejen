import { db } from "@/lib/db"
import { getAdminInfo, isAdmin } from "@/utils/roles"
import { auth } from "@clerk/nextjs/server"
import { NextRequest, NextResponse } from "next/server"

import * as Sentry from "@sentry/nextjs"

const { logger } = Sentry;
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = await params
    try {
        const { userId, isAdmin } = await getAdminInfo()
        if (!isAdmin) {
            logger.warn(
                `[COURSE_ID_DELETE_DELETE]: Unauthorized: User ${userId} is not authorized yet to delete course ${courseId}`
            )
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // find unique to ensure it exists before deleting
        const course = await db.course.findUnique({
            where: {
                id: courseId,
                // userId
            },
        })

        // if no course found
        if (!course) {
            logger.warn(
                `[COURSE_ID_DELETE_DELETE]: Not Found: Course ${courseId} not found`
            )
            return new NextResponse("Not found", { status: 404 })
        }

        // delete course
        const deletedCourse = await db.course.delete({
            where: {
                id: courseId,
                // userId
            }
        })
        logger.info(`[COURSE_ID_DELETE_DELETE]: OK: Course ${courseId} deleted successfully`)
        return NextResponse.json(deletedCourse)
    } catch (error) {
        logger.error(`[COURSE_ID_DELETE_DELETE]: Internal Error: Failed to delete course ${courseId}, ${error}`)
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = await params
    const { title, description, imageUrl, price, } = await req.json()
    try {
        //  admin users can update the course even if they didn't create it..
        const { userId } = await auth()
        const admin = await isAdmin()
        if (!userId || !admin) {
            logger.warn(
                `[COURSE_ID_DELETE_DELETE]: Unauthorized: User ${userId} is not authorized yet to delete course ${courseId}`
            )
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const course = await db.course.update({
            where: {
                id: courseId,
            },
            data: {
                title,
                description,
                imageUrl,
                price,
            }
        })

        return NextResponse.json(course)
    } catch (error) {
        logger.error(`[COURSE_ID_DELETE_DELETE]: Internal Error: Failed to delete course ${courseId}, ${error}`)
        Sentry.captureException(error)
        return new NextResponse("Internal server error", { status: 500 })
    }
}
