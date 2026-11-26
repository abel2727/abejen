import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Lock, PlayCircle } from 'lucide-react';

import { db } from '@/lib/db';
import { Badge } from '@/components/ui/badge';

interface SubjectPageProps {
  params: Promise<{ courseId: string; subjectId: string }>;
}

export default async function SubjectPage({ params }: SubjectPageProps) {
  const { userId } = await auth();
  const { courseId, subjectId } = await params;

  if (!userId) {
    return redirect('/');
  }

  const subject = await db.subject.findUnique({
    where: {
      id: subjectId,
      courseId,
    },
    include: {
      course: true,
      chapters: {
        where: {
          isPublished: true,
        },
        orderBy: {
          position: 'asc',
        },
      },
    },
  });

  if (!subject) {
    return redirect('/');
  }

  const purchase = await db.purchase.findUnique({
    where: {
      userId_courseId: {
        userId,
        courseId,
      },
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div>
        <p className="text-sm text-slate-500 mb-1">
          {subject.course.title}
        </p>
        <h1 className="text-2xl font-semibold text-slate-900">
          {subject.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {subject.chapters.length} chapter
          {subject.chapters.length === 1 ? '' : 's'} in this subject
        </p>
      </div>

      <div className="space-y-2">
        {subject.chapters.map((chapter) => {
          const locked =
            !chapter.isFree && (!purchase || purchase.approved === false);

          return (
            <Link
              key={chapter.id}
              href={`/courses/${courseId}/chapters/${chapter.id}`}
              className="block"
            >
              <div className="flex items-center justify-between border rounded-xl px-3 py-2 hover:border-sky-600 hover:bg-sky-50 transition">
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 text-xs w-6 text-right">
                    {chapter.position}.
                  </span>
                  <div className="flex items-center gap-2">
                    {locked ? (
                      <Lock className="w-4 h-4 text-slate-400" />
                    ) : (
                      <PlayCircle className="w-4 h-4 text-sky-500" />
                    )}
                    <span className="text-sm font-medium text-slate-800 line-clamp-1">
                      {chapter.title}
                    </span>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="text-[11px] border-slate-300 text-slate-600"
                >
                  {chapter.isFree ? 'Free preview' : 'Locked'}
                </Badge>
              </div>
            </Link>
          );
        })}

        {subject.chapters.length === 0 && (
          <p className="text-sm text-slate-500 italic">
            No chapters have been published in this subject yet.
          </p>
        )}
      </div>
    </div>
  );
}


