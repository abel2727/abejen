import { db } from "@/lib/db";
import { DiscountType, Prisma } from "@prisma/client";

const MAX_BASE_LENGTH = 20;
const MAX_GENERATION_RETRIES = 3;

export function slugifyName(firstName: string, lastName: string): string {
  const raw = `${firstName}${lastName}`
    .normalize("NFD")
    .replace(new RegExp("[\\u0300-\\u036f]", "g"), "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return raw.slice(0, MAX_BASE_LENGTH) || "user";
}

export async function generateUniqueCode(
  firstName: string,
  lastName: string
): Promise<string> {
  const base = slugifyName(firstName, lastName);

  const existing = await db.promoCode.findMany({
    where: { code: { startsWith: base } },
    select: { code: true },
  });
  const existingCodes = new Set(existing.map((e) => e.code));

  if (!existingCodes.has(base)) return base;

  let suffix = 2;
  while (existingCodes.has(`${base}${suffix}`)) {
    suffix++;
  }
  return `${base}${suffix}`;
}

export async function createPromoCodeWithGeneratedCode(
  firstName: string,
  lastName: string,
  data: Omit<Prisma.PromoCodeCreateInput, "code" | "owner" | "course"> & {
    ownerId: string;
    courseId: string | null;
  }
) {
  const { ownerId, courseId, ...rest } = data;

  for (let attempt = 0; attempt < MAX_GENERATION_RETRIES; attempt++) {
    const code = await generateUniqueCode(firstName, lastName);
    try {
      return await db.promoCode.create({
        data: {
          ...rest,
          code,
          owner: { connect: { id: ownerId } },
          ...(courseId ? { course: { connect: { id: courseId } } } : {}),
        },
      });
    } catch (error) {
      const isUniqueConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002";
      if (!isUniqueConflict || attempt === MAX_GENERATION_RETRIES - 1) {
        throw error;
      }
    }
  }

  throw new Error("Failed to generate a unique promo code");
}

export function computeDiscountedPrice(
  coursePrice: number | null | undefined,
  promo: { discountType: DiscountType; discountValue: number } | null | undefined
): { finalPrice: number | null; discountAmount: number } {
  if (coursePrice == null || !promo) {
    return { finalPrice: coursePrice ?? null, discountAmount: 0 };
  }

  const rawDiscount =
    promo.discountType === DiscountType.PERCENTAGE
      ? coursePrice * (promo.discountValue / 100)
      : promo.discountValue;

  const discountAmount = Math.min(Math.max(rawDiscount, 0), coursePrice);
  const finalPrice = Math.max(coursePrice - discountAmount, 0);

  return { finalPrice, discountAmount };
}
