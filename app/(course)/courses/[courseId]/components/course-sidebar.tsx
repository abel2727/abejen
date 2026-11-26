import { auth } from '@clerk/nextjs/server';
import { Chapter, Course, UserProgress, Exam } from '@prisma/client';
import { redirect } from 'next/navigation';

import { db } from '@/lib/db';
import { CourseProgress } from '@/components/course-progress';
import { CourseSidebarItem } from './course-sidebar-item';

interface CourseSideBarProps {
  course: Course & {
    subjects: {
      id: string;
      name: string;
      isPublished: boolean;
      chapters: (Chapter & {
        userProgress: UserProgress[] | null;
        exams: Exam[];
      })[];
    }[];
  };
  progressCount: number;
}

export const CourseSideBar = async ({
  course,
  progressCount,
}: CourseSideBarProps) => {
  const { userId } = await auth();

  if (!userId) {
    return redirect('/');
  }

  const purchase = await db.purchase.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId: course.id,
      },
    },
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto border-r shadow-sm">
      <div className="flex flex-col p-8 border-b">
        <h1 className="font-semibold">{course.title}</h1>
        {purchase && (
          <div className="mt-10">
            <CourseProgress variant="success" value={progressCount} />
          </div>
        )}
      </div>
      <div className="flex flex-col w-full">
        {course.subjects.map((subject) => (
          <CourseSidebarItem
            key={subject.id}
            id={subject.id}
            label={subject.name}
            isCompleted={
              !!subject.chapters?.[0]?.userProgress?.every(
                (up) => up.isCompleted
              )
            }
            courseId={course.id}
            isLocked={!subject.isPublished && (!purchase || !purchase.approved)}
            hasExams={subject.chapters.some(
              (chapter) => chapter.exams.length > 0
            )}
          />
        ))}
      </div>
    </div>
  );
};
