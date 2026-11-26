import { db } from '@/lib/db';
import { PromoCodesTable } from './components/PromoCodesTable';
import { PromoCodeRow } from './components/columns';
import { PromoCodeDialog } from './components/PromoCodeDialog';
import { GLOBAL_COURSE_VALUE } from './components/constants';

export default async function PromoCodesPage() {
  const [promoCodes, profiles, courses] = await Promise.all([
    db.promoCode.findMany({
      include: {
        owner: true,
        course: true,
        _count: { select: { purchases: true } },
        purchases: { select: { userId: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.profile.findMany({
      select: {
        id: true,
        userId: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    }),
    db.course.findMany({
      select: { id: true, title: true, price: true },
    }),
  ]);

  const profileByUserId = new Map(profiles.map((p) => [p.userId, p]));

  const ownerOptions = profiles.map((p) => ({
    label: `${p.firstName} ${p.lastName} (${p.email})`,
    value: p.id,
  }));
  const courseOptions = [
    { label: 'Global (all courses)', value: GLOBAL_COURSE_VALUE },
    ...courses.map((c) => ({
      label: c.price ? `${c.title} (ETB ${c.price})` : c.title,
      value: c.id,
    })),
  ];

  const data: PromoCodeRow[] = promoCodes.map((promo) => ({
    id: promo.id,
    code: promo.code,
    ownerId: promo.ownerId,
    ownerName: `${promo.owner.firstName} ${promo.owner.lastName}`,
    courseId: promo.courseId,
    courseTitle: promo.course?.title ?? 'Global (all courses)',
    discountType: promo.discountType,
    discountValue: promo.discountValue,
    isActive: promo.isActive,
    usageCount: promo._count.purchases,
    usedBy: promo.purchases.map((purchase) => {
      const profile = profileByUserId.get(purchase.userId);
      return {
        name: profile
          ? `${profile.firstName} ${profile.lastName}`
          : purchase.userId,
        email: profile?.email ?? '—',
      };
    }),
    createdAt: promo.createdAt.toDateString(),
  }));

  return (
    <div className="p-2 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Promo Codes</h1>
        <PromoCodeDialog
          mode="create"
          owners={ownerOptions}
          courses={courseOptions}
          triggerLabel="Create Promo Code"
        />
      </div>
      <PromoCodesTable
        data={data}
        owners={ownerOptions}
        courses={courseOptions}
      />
    </div>
  );
}
