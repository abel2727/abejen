'use client';

import { useState, useMemo } from 'react';
import { CourseCard } from '@/components/course-card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type SubjectItem = {
  id: string;
  name: string;
  isPublished: boolean;
  chaptersCount: number;
  course: {
    id: string;
    title: string;
    imageUrl: string | null;
    price: number | null;
  };
};

interface SubjectCourseBrowserProps {
  items: SubjectItem[];
}

export default function SubjectCourseBrowser({
  items,
}: SubjectCourseBrowserProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    items[0]?.id ?? null,
  );

  const selected = useMemo(
    () => items.find((s) => s.id === selectedId) ?? null,
    [items, selectedId],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
      {/* Subjects list */}
      <div className="border rounded-xl p-3 h-full max-h-[600px] overflow-y-auto">
        <div className="font-medium mb-2 text-sm text-slate-700">
          Subjects
        </div>
        <div className="space-y-2">
          {items.map((subject) => (
            <button
              key={subject.id}
              type="button"
              onClick={() => setSelectedId(subject.id)}
              className={cn(
                'w-full text-left px-3 py-2 rounded-lg border text-sm flex items-center justify-between hover:border-sky-600 hover:bg-sky-50 transition',
                selectedId === subject.id &&
                  'border-sky-600 bg-sky-50 text-sky-900',
              )}
            >
              <div className="flex flex-col">
                <span className="font-medium">{subject.name}</span>
                <span className="text-xs text-slate-500">
                  {subject.chaptersCount} chapter
                  {subject.chaptersCount === 1 ? '' : 's'}
                </span>
              </div>
              <Badge
                className={cn(
                  'bg-gray-600 hover:bg-gray-700 text-white text-[11px]',
                  subject.isPublished && 'bg-blue-600 hover:bg-blue-700',
                )}
              >
                {subject.isPublished ? 'Published' : 'Draft'}
              </Badge>
            </button>
          ))}
          {items.length === 0 && (
            <p className="text-xs text-slate-500 italic">
              No subjects found for this search.
            </p>
          )}
        </div>
      </div>

      {/* Courses list for selected subject */}
      <div className="lg:col-span-2">
        {selected ? (
          <CourseCard
            id={selected.course.id}
            title={selected.course.title}
            imageUrl={selected.course.imageUrl ?? '/images/hero-image.webp'}
            chaptersLength={selected.chaptersCount}
            price={selected.course.price ?? 0}
            progress={null}
            isVerified={false}
          />
        ) : (
          <div className="h-full flex items-center justify-center border rounded-xl text-sm text-slate-500">
            Select a subject to see its course.
          </div>
        )}
      </div>
    </div>
  );
}


