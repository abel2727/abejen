import { db } from "@/lib/db";

export const getProgress = async (
  userId: string,
  courseId: string
): Promise<number | null> => {
  try {
    // get all published chapters that belong to this course via its subjects
    const publishedChapters = await db.chapter.findMany({
      where: {
        isPublished: true,
        subject: {
          courseId,
        },
      },
      select: {
        id: true,
      },
    });

    // create an array of chapter ids
    const publishedChapterIds = publishedChapters.map((chapter) => chapter.id);

    const validCompletedChapters = await db.userProgress.count({
      where: {
        userId: userId,
        chapterId: {
          in: publishedChapterIds,
        },
        isCompleted: true,
      },
    });

    //calucate progress percentage:
    // completed chapters / total published chapters
    if (publishedChapters.length === 0) {
      return 0;
    }

    const progressPercentage =
      (validCompletedChapters / publishedChapters.length) * 100;

    return progressPercentage;
  } catch {
    return 0;
  }
};