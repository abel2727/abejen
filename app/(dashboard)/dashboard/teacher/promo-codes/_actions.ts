"use server";

import { db } from "@/lib/db";
import { checkRole } from "@/utils/roles";
import { createPromoCodeWithGeneratedCode } from "@/lib/promo";
import { DiscountType, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

async function assertAdmin() {
  if (!(await checkRole("admin"))) {
    throw new Error("Not Authorized");
  }
}

export async function createPromoCode(input: {
  ownerId: string;
  courseId: string | null;
  discountType: DiscountType;
  discountValue: number;
}) {
  try {
    await assertAdmin();

    const owner = await db.profile.findUnique({ where: { id: input.ownerId } });
    if (!owner) return { message: "Owner not found", status: 404 };

    await createPromoCodeWithGeneratedCode(owner.firstName, owner.lastName, {
      ownerId: input.ownerId,
      courseId: input.courseId,
      discountType: input.discountType,
      discountValue: input.discountValue,
    });

    revalidatePath("/dashboard/teacher/promo-codes");
    return { message: "Promo code created", status: 200 };
  } catch (err) {
    return { message: err instanceof Error ? err.message : "Failed to create promo code", status: 500 };
  }
}

export async function updatePromoCode(
  id: string,
  patch: {
    code?: string;
    courseId?: string | null;
    discountType?: DiscountType;
    discountValue?: number;
  }
) {
  try {
    await assertAdmin();

    const existing = await db.promoCode.findUnique({
      where: { id },
      include: { _count: { select: { purchases: true } } },
    });
    if (!existing) return { message: "Promo code not found", status: 404 };
    if (existing._count.purchases > 0) {
      return { message: "Promo code is locked (already used) and cannot be edited", status: 409 };
    }

    await db.promoCode.update({
      where: { id },
      data: {
        code: patch.code?.trim().toLowerCase(),
        course:
          patch.courseId === undefined
            ? undefined
            : patch.courseId
              ? { connect: { id: patch.courseId } }
              : { disconnect: true },
        discountType: patch.discountType,
        discountValue: patch.discountValue,
      },
    });

    revalidatePath("/dashboard/teacher/promo-codes");
    return { message: "Promo code updated", status: 200 };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { message: "That code is already taken", status: 409 };
    }
    return { message: err instanceof Error ? err.message : "Failed to update promo code", status: 500 };
  }
}

export async function setPromoCodeActive(id: string, isActive: boolean) {
  try {
    await assertAdmin();

    const existing = await db.promoCode.findUnique({ where: { id } });
    if (!existing) return { message: "Promo code not found", status: 404 };

    await db.promoCode.update({
      where: { id },
      data: { isActive },
    });

    revalidatePath("/dashboard/teacher/promo-codes");
    return {
      message: isActive ? "Promo code activated" : "Promo code deactivated",
      status: 200,
    };
  } catch (err) {
    return { message: err instanceof Error ? err.message : "Failed to update promo code", status: 500 };
  }
}

export async function deletePromoCode(id: string) {
  try {
    await assertAdmin();

    const existing = await db.promoCode.findUnique({
      where: { id },
      include: { _count: { select: { purchases: true } } },
    });
    if (!existing) return { message: "Promo code not found", status: 404 };
    if (existing._count.purchases > 0) {
      return { message: "Promo code is locked (already used) and cannot be deleted", status: 409 };
    }

    await db.promoCode.delete({ where: { id } });

    revalidatePath("/dashboard/teacher/promo-codes");
    return { message: "Promo code deleted", status: 200 };
  } catch (err) {
    return { message: err instanceof Error ? err.message : "Failed to delete promo code", status: 500 };
  }
}
