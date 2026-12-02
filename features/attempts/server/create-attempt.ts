import { getPublishedQuestions } from "@/features/questions/server/get-published-questions";
import type { CreateAttemptRequest } from "@/features/attempts/types";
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

export async function createAttempt(input: CreateAttemptRequest): Promise<StoredAttempt> {
  const questions = await getPublishedQuestions(input.examId);
  if (!questions.length) throw new Error("The exam has no published questions.");

  const responsesByQuestion = new Map(input.responses.map((response) => [response.questionId, response.selectedAnswerIds]));
  if (responsesByQuestion.size !== input.responses.length) throw new Error("A question can only be submitted once.");

  const answers = questions.map((question) => {
    const selectedAnswerIds = responsesByQuestion.get(question.id) ?? [];
    const validAnswerIds = new Set(question.answers.map((answer) => answer.id));
    if (selectedAnswerIds.some((answerId) => !validAnswerIds.has(answerId))) throw new Error("An answer does not belong to its question.");
    const correctAnswerIds = question.answers.filter((answer) => answer.isCorrect).map((answer) => answer.id);
    return { questionId: question.id, selectedAnswerIds, isCorrect: hasSameAnswers(correctAnswerIds, selectedAnswerIds) };
  });

  if (input.responses.some((response) => !questions.some((question) => question.id === response.questionId))) throw new Error("A question does not belong to this exam.");

  const correctAnswers = answers.filter((answer) => answer.isCorrect).length;
  const scorePercent = Math.round((correctAnswers / questions.length) * 100);
  const completedAt = new Date();
  const startedAt = new Date(completedAt.getTime() - input.durationSeconds * 1000);

  await ensureProgressDatabase();
  return progress.$transaction(async (transaction) => {
    await transaction.$executeRaw`
      INSERT INTO "Attempt" ("exam_id", "mode", "started_at", "completed_at", "duration_seconds", "total_questions", "correct_answers", "score_percent")
      VALUES (${input.examId}, ${input.mode}, ${startedAt.toISOString()}, ${completedAt.toISOString()}, ${input.durationSeconds}, ${questions.length}, ${correctAnswers}, ${scorePercent})
    `;
    const rows = await transaction.$queryRaw<Array<{ id: bigint }>>`SELECT last_insert_rowid() AS id`;
    const attemptId = Number(rows[0]?.id);
    if (!attemptId) throw new Error("Unable to create the attempt.");

    await Promise.all(answers.map((answer) => transaction.$executeRaw`
      INSERT INTO "AttemptAnswer" ("attempt_id", "question_id", "selected_answer_ids", "is_correct", "answered_at")
      VALUES (${attemptId}, ${answer.questionId}, ${JSON.stringify(answer.selectedAnswerIds)}, ${answer.isCorrect ? 1 : 0}, ${answer.selectedAnswerIds.length ? completedAt.toISOString() : null})
    `));

    return { id: attemptId, scorePercent, correctAnswers, totalQuestions: questions.length };
  });
}
