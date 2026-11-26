import { db } from "@/lib/db";

import { getAdminInfo } from "@/utils/roles";
import * as Sentry from "@sentry/nextjs";
import { NextRequest, NextResponse } from "next/server";

const { logger } = Sentry;

// create a new simulation

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ simulationId: string }> }
) {
  const { simulationId } = await params;

  try {
    const { isAdmin } = await getAdminInfo()
    if (!isAdmin) {
      logger.warn(
        `[COURSE_ID_SIMULATION_PUT]: Unauthorized: User is not an admin to update the simulation ${simulationId}`
      )
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await req.json();
    const { courseId, name, description, questions } = body;

    // Validate required fields
    if ((!courseId && !name) || !questions || questions.length === 0) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Process questions and check for duplicates within this chapter
    // Use a transaction to ensure data integrity
    const exam = await db.$transaction(async (tx) => {
      // 1. Delete existing questions (cascades to answers)
      await tx.question.deleteMany({
        where: {
          examId: simulationId,
        },
      });

      // 2. Update exam details and create new questions
      return await tx.exam.update({
        where: {
          id: simulationId,
        },
        data: {
          isSimulation: true,
          name,
          description,
          courseId,
          questions: {
            create: questions.map((q: { question: string; explanation?: string; imageUrl?: string; answers: { text: string; isCorrect: boolean }[] }) => ({
              question: q.question,
              explanation: q.explanation,
              imageUrl: q.imageUrl,
              answers: {
                create: q.answers.map((a: { text: string; isCorrect: boolean }) => ({
                  text: a.text,
                  isCorrect: a.isCorrect,
                })),
              },
            })),
          },
        },
        include: {
          questions: {
            include: {
              answers: true,
            },
          },
        },
      });
    });

    logger.info(`[COURSE_ID_SIMULATION_PUT]: OK: Simulation ${simulationId} updated successfully`)
    return NextResponse.json(exam);
  } catch (error) {
    logger.error(`[COURSE_ID_SIMULATION_PUT]: Internal Error: Failed to update simulation ${simulationId}, ${error}`)
    Sentry.captureException(error)
    return new NextResponse("Internal server error", { status: 500 });
  }
}
