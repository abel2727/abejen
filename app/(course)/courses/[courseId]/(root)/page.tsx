import { db } from '@/lib/db';
import { redirect } from 'next/navigation';

export default async function CourseDetail({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  // fetch unique course
  const { courseId } = await params;
  const course = await db.course.findUnique({
    where: {
      id: courseId,
    },
    include: {
      subjects: {
        where: {
          isPublished: true,
        },
        orderBy: {
          position: 'asc',
        },
        include: {
          chapters: {
            where: {
              isPublished: true,
            },
            orderBy: {
              position: 'asc',
            },
          },
        },
      },
    },
  });

  if (!course || !course.subjects?.length) return redirect('/');

  return redirect(
    `/courses/${course.id}/chapters/${course?.subjects?.[0]?.chapters?.[0]?.id}`
  );
}
