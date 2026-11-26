import { db } from "@/lib/db";
import { getAdminInfo } from "@/utils/roles";
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs"

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ courseId: string; chapterId: string }> }
) {

  const { userId, isAdmin } = await getAdminInfo()
  const { logger } = Sentry
  const { courseId, chapterId } = await params
  try {

    if (!isAdmin) {
      logger.warn(`[COURSE_ID_CHAPTER_ID_DELETE]: Unauthorized: User ${userId} is not an admin to delete chapter ${chapterId}`)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // const ownCourse = await db.course.findUnique({
    //   where: {
    //     id: courseId,
    //     userId,
    //   },
    // });

    // if (!ownCourse) {
    //   logger.info(`[COURSE_ID_CHAPTER_ID_DELETE]: Unauthorized: User ${userId} is not the owner of course ${courseId}`)
    //   return new NextResponse("Unauthorized", { status: 401 });
    // }

    const chapter = await db.chapter.findUnique({
      where: {
        id: chapterId,
      },
      include: {
        subject: true,
      }
    });

    if (!chapter) {
      logger.info(`[COURSE_ID_CHAPTER_ID_DELETE]: Not Found: Chapter ${chapterId} not found for course ${courseId}`)
      return NextResponse.json({ error: "Not Found" }, { status: 404 });
    }

    if (chapter.videoUrl) {
      const existingCatboxData = await db.catboxData.findFirst({
        where: {
          chapterId: chapterId,
        },
      });

      if (existingCatboxData) {
        await db.catboxData.delete({
          where: {
            id: existingCatboxData.id,
          },
        });
      }
    }

    const deletedChapter = await db.chapter.delete({
      where: {
        id: chapterId,
      },
    });

    logger.info(`[COURSE_ID_CHAPTER_ID_DELETE]: OK: Chapter ${chapterId} deleted successfully`)
    return NextResponse.json(deletedChapter);
  } catch {
    logger.error(`[COURSE_ID_CHAPTER_ID_DELETE]: Internal Error: Failed to delete chapter ${chapterId}`)
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}


export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ courseId: string; chapterId: string }> }
) {

  const { userId, isAdmin } = await getAdminInfo()

  const { courseId, chapterId } = await params
  const { logger } = Sentry
  try {
    const { ...values } = await req.json();

    if (!isAdmin) {
      logger.warn(`[COURSE_ID_CHAPTER_ID_PATCH]: Unauthorized: User ${userId} is not an admin to update chapter ${chapterId}`)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // const ownCourse = await db.course.findUnique({
    //   where: {
    //     id: courseId,
    //     userId,
    //   },
    // });

    // if (!ownCourse) {
    //   logger.warn(`[COURSE_ID_CHAPTER_ID_PATCH]: Unauthorized: User ${userId} is not the owner of course ${courseId}`)
    //   return new NextResponse("Unauthorized", { status: 401 });
    // }

    const chapter = await db.chapter.update({
      where: {
        id: chapterId,
      },
      data: {
        ...values,
      },
    });
    if (values.videoUrl) {
      const existingCatboxData = await db.catboxData.findFirst({
        where: {
          chapterId: chapterId,
        },
      });

      if (existingCatboxData) {
        await db.catboxData.delete({
          where: {
            id: existingCatboxData.id,
          },
        });
      }

      // The admin uploads to catbox.moe themselves and pastes the resulting
      // file URL here, so we just record it - no server-side upload call.
      const fileName = values.videoUrl.split("/").pop()!;
      await db.catboxData.create({
        data: {
          chapterId: chapterId,
          fileUrl: values.videoUrl,
          fileName,
        },
      });
    }
    logger.info(`[COURSE_ID_CHAPTER_ID_PATCH]: OK: Chapter ${chapterId} updated successfully`)
    return NextResponse.json(chapter);
  } catch (error) {
    logger.error(`[COURSE_ID_CHAPTER_ID_PATCH]: Internal Error: Failed to update chapter ${chapterId} ${error}`)
    Sentry.captureException(error)
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}