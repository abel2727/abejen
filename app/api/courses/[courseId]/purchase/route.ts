import { db } from "@/lib/db";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { sendPaymentNotification } from "@/lib/telegram";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { logger } = Sentry;
  const { courseId } = await params;
  const { imageUrl } = await req.json();
  try {
    const { userId } = await auth();
    if (!userId) {
      logger.warn(
        `[COURSE_ID_PURCHASE_POST]: Unauthorized: User ${userId} is not authorized yet to purchase course ${courseId}`
      );
      return new NextResponse("Unauthorized", { status: 401 });
    }
    const client = await clerkClient();
    const user = await client.users.getUser(userId)

    const purchase = await db.purchase.findUnique({
      where: {
        userId_courseId: {
          courseId,
          userId,
        },
      },
    });

    if (purchase) {
      await db.purchase.delete({
        where: {
          userId_courseId: {
            courseId,
            userId,
          },
        },
      });
    }

    const newPurchase = await db.purchase.create({
      data: {
        courseId,
        userId,
        imageUrl,
      },
    });

    try {
      const course = await db.course.findUnique({
        where: {
          id: courseId,
        },
      });

      const { failed } = await sendPaymentNotification({
        purchaseId: newPurchase.id,
        imageUrl,
        firstName: user?.firstName,
        lastName: user?.lastName,
        email: user?.emailAddresses?.[0]?.emailAddress,
        courseTitle: course?.title,
        price: course?.price,
        source: "website",
      });
      if (failed) logger.warn(`[COURSE_ID_PURCHASE_POST]: Telegram notification failed for ${failed} target(s), purchase ${newPurchase.id}`);
    } catch (error) {
      logger.error(`[COURSE_ID_PURCHASE_POST]: Telegram Notification Error: Failed to send notification for purchase ${newPurchase.id} ${error}`)
      Sentry.captureException(error)
    }

    logger.info(`[COURSE_ID_PURCHASE_POST]: OK: Course ${courseId} purchased successfully`)
    return NextResponse.json(newPurchase);
  } catch (error) {
    logger.error(`[COURSE_ID_PURCHASE_POST]: Internal Error: Failed to purchase course ${courseId} ${error}`)
    Sentry.captureException(error)
    return new NextResponse("Internal server error", { status: 500 });
  }
}
