import { Menu } from 'lucide-react';
import { Chapter, Course, UserProgress, Exam } from '@prisma/client';

import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

import { CourseSideBar } from './course-sidebar';

interface CourseMobileSidebarProps {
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

export const CourseMobileSidebar = ({
  course,
  progressCount,
}: CourseMobileSidebarProps) => {
  return (
    <Sheet>
      <SheetTrigger className="md:hidden pr-4 hover:opacity-75 transition">
        <Menu />
      </SheetTrigger>
      <SheetContent side="left" className="p-0  w-72">
        <CourseSideBar course={course} progressCount={progressCount} />
      </SheetContent>
    </Sheet>
  );
};
