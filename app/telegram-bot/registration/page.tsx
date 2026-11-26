import RegistrationForm from './components/RegistrationForm';
import { db } from '@/lib/db';

export default async function BotRegisterationPage({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string; firstName?: string; promoCode?: string }>;
}) {
  const { courseId, firstName, promoCode } = await searchParams;
  const courses = await db.course.findMany({
    where: {
      isPublished: true,
    },
  });

  return (
    <div className="py-10">
      <RegistrationForm
        courses={courses}
        courseId={courseId}
        firstName={firstName}
        promoCode={promoCode}
      />
    </div>
  );
}

export const dynamic = 'force-dynamic';
