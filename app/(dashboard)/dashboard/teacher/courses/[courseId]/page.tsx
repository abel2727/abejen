import Banner from '@/components/banner';
import { db } from '@/lib/db';
import { redirect } from 'next/navigation';
import AttachmentForm from './attachment-form';
import Actions from './subjects/[subjectId]/chapters/actions';
import DescriptionForm from './description-form';
import { ImageForm } from './image-form';
import PriceForm from './price-form';
import TitleForm from './title-form';
import SubjectsForm from './subjects-form';

const CourseIdPage = async ({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) => {
  const { courseId } = await params;
  const course = await db.course.findUnique({
    where: {
      id: courseId,
    },
    include: {
      attachments: {
        orderBy: {
          createdAt: 'desc',
        },
      },
      subjects: {
        orderBy: {
          position: 'asc',
        },
        include: {
          chapters: {},
        },
      },
    },
  });

  if (!course) {
    return redirect('/');
  }

  const requiredFields = [
    course.title,
    course.subjects.length > 0,
    course.subjects.some((subject) =>
      subject.chapters.some((chapter) => chapter.isPublished)
    ),
    course.price,
  ];
  const totalFields = requiredFields.length;
  const completedFields = requiredFields.filter(Boolean).length;

  const completionText = `(${completedFields} / ${totalFields})`;

  const isComplete = requiredFields.every(Boolean);

  return (
    <>
      {!course.isPublished && (
        <Banner label="This course is unpublished. It will not be visible to the students." />
      )}
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-y-2">
            <h1 className="text-2xl font-medium">Course setup</h1>
            <span className="text-sm text-slate-700">
              Complete all fields {completionText}
            </span>
          </div>
          <Actions
            disabled={!isComplete}
            courseId={courseId}
            isPublished={course.isPublished}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-16">
          <div className="flex flex-col">
            <TitleForm initialData={course} courseId={course.id} />
          </div>

          <div className="flex flex-col">
            <PriceForm initialData={course} courseId={course.id} />
          </div>

          <div className="flex flex-col">
            <SubjectsForm initialData={course} courseId={course.id} />
          </div>

          <div className="flex flex-col mt-6">
            <DescriptionForm initialData={course} courseId={course.id} />
          </div>

          <div className="flex flex-col">
            <ImageForm initialData={course} courseId={course.id} />
          </div>
          <div className="flex flex-col">
            <AttachmentForm initialData={course} courseId={course.id} />
          </div>
        </div>
      </div>
    </>
  );
};

export default CourseIdPage;
