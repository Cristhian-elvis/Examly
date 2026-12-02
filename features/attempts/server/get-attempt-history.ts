import type { AttemptHistoryItem } from "@/features/attempts/types";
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

export async function getAttemptHistory(): Promise<AttemptHistoryItem[]> {
  await ensureProgressDatabase();
  const attempts = await progress.$queryRaw<AttemptRow[]>`
    SELECT "id", "exam_id", "mode", "completed_at", "duration_seconds", "total_questions", "correct_answers", "score_percent"
    FROM "Attempt"
    ORDER BY "completed_at" DESC, "id" DESC
  `;

  if (!attempts.length) return [];

  const exams = await prisma.exam.findMany({
    where: { id: { in: [...new Set(attempts.map((attempt) => attempt.exam_id))] } },
    include: { certification: true }
  });
  const examsById = new Map(exams.map((exam) => [exam.id, exam]));

  return attempts.flatMap((attempt) => {
    const exam = examsById.get(attempt.exam_id);
    if (!exam) return [];
    return [{
      id: attempt.id,
      examId: attempt.exam_id,
      examTitle: exam.title,
      certificationCode: exam.certification.code,
      certificationName: exam.certification.name,
      mode: attempt.mode,
      completedAt: attempt.completed_at,
      durationSeconds: attempt.duration_seconds,
      totalQuestions: attempt.total_questions,
      correctAnswers: attempt.correct_answers,
      scorePercent: attempt.score_percent
    }];
  });
}
