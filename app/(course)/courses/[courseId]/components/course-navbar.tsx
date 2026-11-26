import { Chapter, Course, UserProgress, Exam } from "@prisma/client"

import NavbarRoutes  from "@/components/navbar-routes";
import { CourseMobileSidebar } from "./course-mobile-sidebar";

// import { CourseMobileSidebar } from "./course-mobile-sidebar";

interface CourseNavbarProps {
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
};


export const CourseNavbar = ({
  course,
  progressCount,
//   currentProfile
}: CourseNavbarProps) => {

  return (

      <div className="p-4 border-b h-full flex items-center bg-white shadow-sm">
        <CourseMobileSidebar
          course={course}
          progressCount={progressCount}
        />
        {/* currentProfile={currentProfile} */}
        <NavbarRoutes
          />      
      </div>

  )
}