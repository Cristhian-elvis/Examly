import type { CompleteAttemptRequest } from "@/features/attempts/types";
import { ensureProgressDatabase, progress } from "@/lib/progress";

interface StoredAttempt {
  id: number;
  scorePercent: number;
  correctAnswers: number;
  totalQuestions: number;
}

function hasSameAnswers(expected: number[], selected: number[]): boolean {
  return expected.length === selected.length && expected.every((answerId) => selected.includes(answerId));
}

interface AttemptQuestionRow {
  question_id: number;
  question_snapshot: string;
}

interface QuestionSnapshot {
  id: number;
  answers: Array<{ id: number; isCorrect: boolean }>;
}

function parseSnapshot(value: string): QuestionSnapshot | null {
  try {
    const snapshot: unknown = JSON.parse(value);
    if (!snapshot || typeof snapshot !== "object") return null;
    const candidate = snapshot as Partial<QuestionSnapshot>;
    return typeof candidate.id === "number" && Array.isArray(candidate.answers) ? candidate as QuestionSnapshot : null;
  } catch {
    return null;
  }
}

export async function createAttempt(input: CompleteAttemptRequest): Promise<StoredAttempt> {
  await ensureProgressDatabase();
  const attemptQuestions = await progress.$queryRaw<AttemptQuestionRow[]>`
    SELECT "question_id", "question_snapshot"
    FROM "AttemptQuestions"
    WHERE "attempt_id" = ${input.attemptId}
    ORDER BY "order" ASC
  `;
  if (!attemptQuestions.length) throw new Error("The attempt has no selected questions.");
  const questions = attemptQuestions.map((row) => ({ questionId: row.question_id, snapshot: parseSnapshot(row.question_snapshot) }));
  if (questions.some((question) => !question.snapshot)) throw new Error("An attempt question is invalid.");

  const responsesByQuestion = new Map(input.responses.map((response) => [response.questionId, response.selectedAnswerIds]));
  if (responsesByQuestion.size !== input.responses.length) throw new Error("A question can only be submitted once.");

  const answers = questions.map((question) => {
    const snapshot = question.snapshot!;
    const selectedAnswerIds = responsesByQuestion.get(question.questionId) ?? [];
    const validAnswerIds = new Set(snapshot.answers.map((answer) => answer.id));
    if (selectedAnswerIds.some((answerId) => !validAnswerIds.has(answerId))) throw new Error("An answer does not belong to its question.");
    const correctAnswerIds = snapshot.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
    return { questionId: question.questionId, selectedAnswerIds, isCorrect: hasSameAnswers(correctAnswerIds, selectedAnswerIds) };
  });

  if (input.responses.some((response) => !questions.some((question) => question.questionId === response.questionId))) throw new Error("A question does not belong to this attempt.");

  const correctAnswers = answers.filter((answer) => answer.isCorrect).length;
  const scorePercent = Math.round((correctAnswers / questions.length) * 100);
  const completedAt = new Date();

  return progress.$transaction(async (transaction) => {
    await transaction.$executeRaw`
      UPDATE "Attempts"
      SET "completed_at" = ${completedAt.toISOString()}, "status" = ${"completed"}, "duration_seconds" = ${input.durationSeconds}, "total_questions" = ${questions.length}, "correct_answers" = ${correctAnswers}, "score_percent" = ${scorePercent}
      WHERE "id" = ${input.attemptId} AND "status" = ${"in_progress"}
    `;
    await Promise.all(answers.map((answer) => transaction.$executeRaw`
      INSERT INTO "AttemptAnswers" ("attempt_id", "question_id", "selected_answer_ids", "is_correct", "answered_at")
      VALUES (${input.attemptId}, ${answer.questionId}, ${JSON.stringify(answer.selectedAnswerIds)}, ${answer.isCorrect ? 1 : 0}, ${answer.selectedAnswerIds.length ? completedAt.toISOString() : null})
    `));

    return { id: input.attemptId, scorePercent, correctAnswers, totalQuestions: questions.length };
  });
}
