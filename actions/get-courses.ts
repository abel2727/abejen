
import { getProgress } from "@/actions/get-progress";
import { db } from "@/lib/db";
import { CourseWithProgressWithCategory } from "@/types";
import { isCoursePaymentVerified } from "./is-course-payment-verified";

type GetCourses = {
  userId: string;
  title?: string;
};

export const getCourses = async ({
  userId,
  title,
}: GetCourses): Promise<CourseWithProgressWithCategory[]> => {
  try {
    const courses = await db.course.findMany({
      where: {
        isPublished: true,
        title: {
          contains: title,
          mode: "insensitive",
        },
      },
      include: {
        subjects: {
          include: {
            chapters: {
              where: {
                isPublished: true,
              },
              select: {
                id: true,
              },
            },
          },
        },
        purchases: {
          where: {
            userId,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // flatten subjects->chapters into a simple chapters array for the type
    const coursesWithFlattened = courses.map((course) => ({
      ...course,
      chapters: course.subjects.flatMap((s) => s.chapters),
    }));

    const coursesWithProgress: CourseWithProgressWithCategory[] =
      await Promise.all(
        coursesWithFlattened.map(async (course) => {
          if (course.purchases.length === 0) {
            return {
              ...course,
              progress: null, // make progress possibly null
              isVerified: false,
            };
          }

          const isVerified = await isCoursePaymentVerified(course.id, userId);
          const progressPercentage = await getProgress(userId, course.id);

          return {
            ...course,
            progress: progressPercentage,
            isVerified,
          };
        }),
      );

    return coursesWithProgress;
  } catch {
    return [];
  }
}