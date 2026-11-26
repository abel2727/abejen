import { db } from "@/lib/db";
import { Answer } from "@prisma/client";
import { getAdminInfo } from "@/utils/roles";
import * as Sentry from "@sentry/nextjs";
import { NextRequest, NextResponse } from "next/server";

const { logger } = Sentry;

// create a new simulation

export async function POST(req: NextRequest) {
  try {
    const { isAdmin } = await getAdminInfo();
    if (!isAdmin) {
      logger.warn(
        `[COURSE_SIMULATION_POST]: Unauthorized: User is not an admin to create a simulation`
      );
      return new NextResponse("Unauthorized", { status: 401 });
    }
    const body = await req.json();
    const { courseId, name, description, questions } = body;

    // Validate required fields
    if ((!courseId && !name) || !questions || questions.length === 0) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    // Process questions and check for duplicates within this chapter
    const processedQuestions = [];

    for (const questionData of questions) {
      // Check if question with exact text already exists in any exam for this chapter
      const existingQuestion = await db.question.findFirst({
        where: {
          question: questionData.question,
          explanation: questionData.explanation,
          imageUrl: questionData.imageUrl,
          exam: {
            courseId,
          },
        },
        include: {
          answers: true,
        },
      });

      if (existingQuestion) {
        // Question exists, check if we need to add new answers
        const newAnswers = [];

        for (const answerData of questionData.answers) {
          const existingAnswer = existingQuestion.answers.find(
            (answer) =>
              answer.text.toLowerCase().trim() ===
              answerData.text.toLowerCase().trim()
          );

          if (!existingAnswer) {
            newAnswers.push({
              text: answerData.text,
              isCorrect: answerData.isCorrect,
            });
          }
        }
        // Use existing question but add new answers if any
        processedQuestions.push({
          question: questionData.question,
          explanation: questionData.explanation,
          imageUrl: questionData.imageUrl,
          answers: {
            create: newAnswers,
          },
        });
      } else {
        // New question, create with all answers
        processedQuestions.push({
          question: questionData.question,
          explanation: questionData.explanation,
          imageUrl: questionData.imageUrl,
          answers: {
            create: questionData.answers.map((answerData: Answer) => ({
              text: answerData.text,
              isCorrect: answerData.isCorrect,
            })),
          },
        });
      }
    }

    // Create the exam with processed questions for the specific chapter
    const exam = await db.exam.create({
      data: {
        isSimulation: true,
        name,
        description,
        courseId,
        questions: {
          create: processedQuestions,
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
    logger.info(
      `[COURSE_SIMULATION_POST]: OK: Simulation ${exam.id} created successfully`
    );
    return NextResponse.json(exam);
  } catch (error) {
    logger.error(
      `[COURSE_SIMULATION_POST]: Internal Error: Failed to create simulation ${error}`
    );
    Sentry.captureException(error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
