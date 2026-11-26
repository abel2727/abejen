"use server";

import { db } from "@/lib/db";
import { profileFormSchema } from "@/schemas/validationSchemas";
import z from "zod";
import { Stream } from "@prisma/client";
import { clerkClient } from "@clerk/nextjs/server";
import { sendPaymentNotification } from "@/lib/telegram";
import { logger } from "@sentry/nextjs";
import * as Sentry from "@sentry/nextjs";
import { computeDiscountedPrice } from "@/lib/promo";
// create a user first
//  a profile
//  purchase

const formSchema = profileFormSchema.extend({
  courseId: z.string().min(1, { message: "Course is required" }),
  imageUrl: z.url({ message: "Image URL is required" }),
  promoCode: z.string().optional(),
});
type formType = z.infer<typeof formSchema>;

export async function handleTelegramRegistration(data: formType) {
  const isSuccessFul = formSchema.safeParse(data);
  if (!isSuccessFul)
    return { message: "Validation Error", status: 400 };

  let userId;
  try {
    const client = await clerkClient();

    // check if the user exists

    const user = await client.users.getUserList({ emailAddress: [data.email] });

    if (user.data.length > 0) {
      userId = user.data[0].id;
    } else {
      const newUser = await client.users.createUser({
        emailAddress: [data.email],
        password: crypto.randomUUID().toString(),
      });
      userId = newUser.id;
    }

    // create a profile
    await db.profile.upsert({
      where: { userId },
      update: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone_number: data.phoneNumber,
        stream:
          data.stream === "Natural science"
            ? Stream.NATURAL_SCIENCE
            : Stream.SOCIAL_SCIENCE,
        university: data.university,
        referrer: data.referrer,
      },
      create: {
        userId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone_number: data.phoneNumber,
        stream:
          data.stream === "Natural science"
            ? Stream.NATURAL_SCIENCE
            : Stream.SOCIAL_SCIENCE,
        university: data.university,
        referrer: data.referrer,
      },
    });

    const purchase = await db.purchase.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId: data.courseId,
        },
      },
    });
    if (!purchase || !purchase.approved) {
      const course = await db.course.findUnique({
        where: {
          id: data.courseId,
        },
      });

      let promo = null;
      if (data.promoCode) {
        const foundPromo = await db.promoCode.findUnique({
          where: { code: data.promoCode.trim().toLowerCase() },
          include: { owner: true },
        });
        if (
          foundPromo &&
          foundPromo.isActive &&
          (!foundPromo.courseId || foundPromo.courseId === data.courseId)
        ) {
          promo = foundPromo;
        }
      }
      const { finalPrice, discountAmount } = computeDiscountedPrice(
        course?.price,
        promo
      );

      // create a purchase
      const newPurchase = await db.purchase.upsert({
        where: {
          userId_courseId: {
            userId,
            courseId: data.courseId,
          },
        },
        update: {
          imageUrl: data.imageUrl,
          promoCodeId: promo?.id ?? null,
          discountAppliedAmount: promo ? discountAmount : null,
        },
        create: {
          userId,
          courseId: data.courseId,
          imageUrl: data.imageUrl,
          promoCodeId: promo?.id ?? null,
          discountAppliedAmount: promo ? discountAmount : null,
        },
      })

      try {
        const { failed } = await sendPaymentNotification({
          purchaseId: newPurchase.id,
          imageUrl: data.imageUrl,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          phone: data.phoneNumber,
          courseTitle: course?.title,
          price: course?.price,
          promo: promo
            ? `${promo.code} (owner: ${promo.owner.firstName} ${promo.owner.lastName}) — was ${course?.price} ETB, now ${finalPrice} ETB`
            : null,
          source: "telegram",
        });
        if (failed) logger.warn(`[TELEGRAM_REGISTRATION]: Telegram notification failed for ${failed} target(s), purchase ${newPurchase.id}`);
      } catch (error) {
        logger.error(`[COURSE_ID_PURCHASE_POST]: Telegram Notification Error: Failed to send notification for purchase ${newPurchase.id} ${error}`)
        Sentry.captureException(error)
      }
    };
    return { message: "Registration successful", status: 200 };
  } catch (error) {
    console.log(error);
    return { message: "Registration failed", status: 500 };
  }
}
