import type { AttemptHistoryItem, AttemptReview, AttemptReviewQuestion } from "@/features/attempts/types";
import { prisma } from "@/lib/prisma";
import { ensureProgressDatabase, progress } from "@/lib/progress";

interface AttemptRow {
  id: number;
  exam_id: number;
  mode: "practice" | "exam";
  completed_at: string;
  duration_seconds: number;
  total_questions: number;
  correct_answers: number;
  score_percent: number;
}

interface AttemptAnswerRow {
  question_id: number;
  selected_answer_ids: string;
  is_correct: number;
}

interface AttemptQuestionRow {
  question_id: number;
  question_snapshot: string;
}

function parseSelectedAnswerIds(value: string): number[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((id) => typeof id === "number") ? parsed : [];
  } catch {
    return [];
  }
}

function parseQuestionSnapshot(value: string): AttemptReviewQuestion | null {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    const question = parsed as Partial<AttemptReviewQuestion>;
    if (typeof question.id !== "number" || typeof question.prompt !== "string" || typeof question.skill !== "string" || !Array.isArray(question.answers)) return null;
    return {
      id: question.id,
      prompt: question.prompt,
      skill: question.skill,
      explanation: question.explanation ?? null,
      answers: question.answers,
      selectedAnswerIds: [],
      isCorrect: false
    };
  } catch {
    return null;
  }
}

export async function getAttemptReview(attemptId: number): Promise<AttemptReview | null> {
  await ensureProgressDatabase();
  const rows = await progress.$queryRaw<AttemptRow[]>`
    SELECT "id", "exam_id", "mode", "completed_at", "duration_seconds", "total_questions", "correct_answers", "score_percent"
    FROM "Attempts"
    WHERE "id" = ${attemptId}
  `;
  const row = rows[0];
  if (!row) return null;

  const [attemptAnswers, attemptQuestions, exam] = await Promise.all([
    progress.$queryRaw<AttemptAnswerRow[]>`
      SELECT "question_id", "selected_answer_ids", "is_correct"
      FROM "AttemptAnswers"
      WHERE "attempt_id" = ${attemptId}
    `,
    progress.$queryRaw<AttemptQuestionRow[]>`
      SELECT "question_id", "question_snapshot"
      FROM "AttemptQuestions"
      WHERE "attempt_id" = ${attemptId}
      ORDER BY "order" ASC
    `,
    prisma.exam.findUnique({
      where: { id: row.exam_id },
      include: {
        certification: true,
        questions: {
          orderBy: { order: "asc" },
          include: {
            question: {
              include: {
                answers: { orderBy: { order: "asc" } },
                topics: { include: { topic: true }, take: 1 }
              }
            }
          }
        }
      }
    })
  ]);
  if (!exam) return null;

  const answersByQuestionId = new Map(attemptAnswers.map((answer) => [answer.question_id, answer]));
  const attempt: AttemptHistoryItem = {
    id: row.id,
    examTitle: exam.title,
    certificationCode: exam.certification.code,
    certificationName: exam.certification.name,
    mode: row.mode,
    completedAt: row.completed_at,
    durationSeconds: row.duration_seconds,
    totalQuestions: row.total_questions,
    correctAnswers: row.correct_answers,
    scorePercent: row.score_percent
  };
  const snapshots = attemptQuestions.map((row) => parseQuestionSnapshot(row.question_snapshot)).filter((question): question is AttemptReviewQuestion => question !== null);
  if (snapshots.length) {
    return {
      attempt,
      questions: snapshots.map((question) => ({
        ...question,
        selectedAnswerIds: parseSelectedAnswerIds(answersByQuestionId.get(question.id)?.selected_answer_ids ?? "[]"),
        isCorrect: answersByQuestionId.get(question.id)?.is_correct === 1
      }))
    };
  }
  const questions: AttemptReviewQuestion[] = exam.questions.map(({ question }) => {
    const answer = answersByQuestionId.get(question.id);
    return {
      id: question.id,
      prompt: question.prompt,
      skill: question.topics[0]?.topic.name ?? "General",
      explanation: question.explanation,
      answers: question.answers.map(({ id, text, isCorrect }) => ({ id, text, isCorrect })),
      selectedAnswerIds: answer ? parseSelectedAnswerIds(answer.selected_answer_ids) : [],
      isCorrect: answer?.is_correct === 1
    };
  });

  return { attempt, questions };
}
