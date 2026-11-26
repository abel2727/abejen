import { Chapter, Course } from "@prisma/client";
import { db } from "@/lib/db";
import { getProgress } from "./get-progress";

type CourseWithProgress = Course & {
    chapters: Chapter[];
    progress: number | null;
}

type DashboardCourses = {
    completedCourses: CourseWithProgress[];
    coursesInProgress: CourseWithProgress[];
    isVerified: boolean;
}

export const getDashboardCourses = async (
    userId: string,
): Promise<DashboardCourses> => {
    try {
        const purchasedCourses = await db.purchase.findMany({
            where: {
                userId,
                approved: true,
            },
            select: {
                course: {
                    include: {
                        subjects: {
                            include: {
                                chapters: {
                                    where: {
                                        isPublished: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        const courses = purchasedCourses.map((purchase) => {
            const course = purchase.course as Course & {
                subjects: { chapters: Chapter[] }[];
            };
            const chapters = course.subjects.flatMap((s) => s.chapters);
            return {
                ...course,
                chapters,
                progress: null as number | null,
            };
        }) as CourseWithProgress[];

        for (const course of courses) {
            const progress = await getProgress(userId, course.id);
            course["progress"] = progress;
        }

        const completedCourses = courses.filter(
            (course: CourseWithProgress) => course.progress === 100,
        );
        const coursesInProgress = courses.filter(
            (course: CourseWithProgress) =>
                course.progress ? course.progress < 100 : course.progress === 0,
        );

        return {
            completedCourses,
            coursesInProgress,
            isVerified: true,
        };
    } catch {
        return {
            completedCourses: [],
            coursesInProgress: [],
            isVerified: false,
        };
    }
}