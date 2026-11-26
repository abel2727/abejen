import { db } from "@/lib/db";

import { Attachment, Chapter, ChapterNote, ChapterResource } from "@prisma/client";


interface getChapterProps {
    userId: string;
    courseId: string;
    chapterId: string;
};

export const getChapter = async ({
    userId,
    courseId,
    chapterId
}: getChapterProps) => {
    try {

        const purchase = await db.purchase.findUnique({
            where: {
                userId_courseId: {
                    userId,
                    courseId,
                },
            }
        });

        const course = await db.course.findUnique({
            where: {
                isPublished: true,
                id: courseId,
            },
            select: {
                price: true,
                imageUrl: true,
                title: true,
                exams: {
                    select: {
                        id: true,
                        name: true,
                        description: true
                    },
                    orderBy: {
                        createdAt: "desc",
                    }

                }
            }
        });

        const chapter = await db.chapter.findUnique({
            where: {
                id: chapterId,
                isPublished: true,
            },
            include: {
                exams: {
                    include: {
                        questions: {
                            include: {
                                answers: true,
                            },
                        },
                    },
                }
            }
        });

        if (!chapter || !course) {
            throw new Error("Chapter or course not found");
        }

        let catboxData = null;
        let attachments: Attachment[] = [];
        let notes: ChapterNote[] = [];
        let resources: ChapterResource[] = [];
        let nextChapter: Chapter | null = null;

        if (purchase) {
            attachments = await db.attachment.findMany({
                where: {
                    courseId: courseId,
                },
            });
        }

        if (chapter.isFree || purchase) {
            catboxData = await db.catboxData.findUnique({
                where: {
                    chapterId: chapterId,
                },
            });

            notes = await db.chapterNote.findMany({
                where: {
                    chapterId: chapterId,
                },
                orderBy: {
                    createdAt: "asc",
                },
            });

            resources = await db.chapterResource.findMany({
                where: {
                    chapterId: chapterId,
                },
                orderBy: {
                    createdAt: "asc",
                },
            });

            nextChapter = await db.chapter.findFirst({
                where: {
                    isPublished: true,
                    subject: {
                        courseId,
                    },
                    position: {
                        gt: chapter?.position,
                    },
                },
                orderBy: {
                    position: "asc",
                },
            });
        }

        const userProgress = await db.userProgress.findUnique({
            where: {
                userId_chapterId: {
                    userId,
                    chapterId,
                },
            },
        });

        return {
            chapter,
            course,
            catboxData,
            attachments,
            notes,
            resources,
            nextChapter,
            userProgress,
            purchase,
        };

    } catch (error) {
        return {
            chapter: null,
            course: null,
            catboxData: null,
            attachments: null,
            notes: null,
            resources: null,
            nextChapter: null,
            userProgress: null,
            purchase: null,
        }
    }
}