"use server";

import { db } from "@/lib/db";
import { computeDiscountedPrice } from "@/lib/promo";

export type PromoValidationResult =
  | { valid: false; reason: "not_found" | "course_mismatch" | "inactive" }
  | {
      valid: true;
      promo: {
        code: string;
        discountType: "PERCENTAGE" | "FIXED";
        discountValue: number;
        courseId: string | null;
        courseTitle: string;
        ownerName: string;
        finalPrice: number | null;
      };
    };

export async function validatePromoCode(
  code: string,
  courseId?: string
): Promise<PromoValidationResult> {
  const normalized = code.trim().toLowerCase();

  const promo = await db.promoCode.findUnique({
    where: { code: normalized },
    include: { course: true, owner: true },
  });

  if (!promo) return { valid: false, reason: "not_found" };
  if (!promo.isActive) return { valid: false, reason: "inactive" };
  if (promo.courseId && courseId && promo.courseId !== courseId) {
    return { valid: false, reason: "course_mismatch" };
  }

  const course =
    promo.course ?? (courseId ? await db.course.findUnique({ where: { id: courseId } }) : null);
  const { finalPrice } = computeDiscountedPrice(course?.price, promo);

  return {
    valid: true,
    promo: {
      code: promo.code,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      courseId: promo.courseId,
      courseTitle: course?.title ?? "Any course",
      ownerName: `${promo.owner.firstName} ${promo.owner.lastName}`,
      finalPrice,
    },
  };
}
