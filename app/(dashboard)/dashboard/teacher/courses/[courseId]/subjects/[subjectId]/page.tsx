import Banner from '@/components/banner';
import { db } from '@/lib/db';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import SubjectsChaptersForm from './subjects-chapters-form';
import SubjectNameForm from './subject-name-form';
import SubjectActions from './subject-actions';

const SubjectPage = async ({
  params,
}: {
  params: Promise<{ courseId: string; subjectId: string }>;
}) => {
  const { courseId, subjectId } = await params;
  const subject = await db.subject.findUnique({
    where: {
      id: subjectId,
    },
    include: {
      course: true,
      chapters: {
        orderBy: {
          position: 'asc',
        },
      },
    },
  });

  if (!subject || subject.courseId !== courseId) {
    return redirect('/');
  }

  const requiredFields = [subject.name];
  const totalFields = requiredFields.length;
  const completedFields = requiredFields.filter(Boolean).length;
  const completionText = `(${completedFields}/${totalFields})`;
  const isComplete = requiredFields.every(Boolean);

  return (
    <>
      {!subject.isPublished && (
        <Banner label="This subject is unpublished. It will not be visible to the students." />
      )}
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="w-full">
            <Link
              href={`/dashboard/teacher/courses/${courseId}`}
              className="flex items-center text-sm hover:opacity-75 transition mb-6"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to course
            </Link>
            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col gap-y-2">
                <h1 className="text-2xl font-medium">Subject setup</h1>
                <span className="text-sm text-slate-700">
                  Complete all fields {completionText}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  {isComplete ? 'Ready' : 'Incomplete'}
                </span>
                <SubjectActions
                  disabled={!isComplete}
                  courseId={courseId}
                  subjectId={subjectId}
                  isPublished={subject.isPublished}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 mt-6">
          <div className="flex flex-col ">
            <SubjectNameForm
              subject={subject}
              courseId={courseId}
              subjectId={subjectId}
            />
          </div>
          <div></div>
          <SubjectsChaptersForm
            subject={subject}
            courseId={courseId}
            subjectId={subjectId}
          />
        </div>
      </div>
    </>
  );
};

export default SubjectPage;
