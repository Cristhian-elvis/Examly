import { PrismaClient } from "@prisma/client";

const globalForProgress = globalThis as unknown as { progress?: PrismaClient };

export const progress = globalForProgress.progress ?? new PrismaClient({
  datasources: { db: { url: "file:./progress.db" } }
});

if (process.env.NODE_ENV !== "production") globalForProgress.progress = progress;

export async function ensureProgressDatabase(): Promise<void> {
  await progress.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Attempts" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "exam_id" INTEGER NOT NULL,
        "mode" TEXT NOT NULL,
        "started_at" TEXT NOT NULL,
        "completed_at" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'completed',
        "duration_seconds" INTEGER NOT NULL,
        "total_questions" INTEGER NOT NULL,
        "correct_answers" INTEGER NOT NULL,
        "score_percent" INTEGER NOT NULL
      )`);
  await progress.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "AttemptAnswers" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "attempt_id" INTEGER NOT NULL,
        "question_id" INTEGER NOT NULL,
        "selected_answer_ids" TEXT NOT NULL,
        "is_correct" INTEGER NOT NULL,
        "answered_at" TEXT,
        FOREIGN KEY ("attempt_id") REFERENCES "Attempts"("id") ON DELETE CASCADE
      )`);
  await progress.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "AttemptQuestions" (
        "attempt_id" INTEGER NOT NULL,
        "question_id" INTEGER NOT NULL,
        "order" INTEGER NOT NULL,
        "question_snapshot" TEXT NOT NULL,
        PRIMARY KEY ("attempt_id", "question_id"),
        UNIQUE ("attempt_id", "order"),
        FOREIGN KEY ("attempt_id") REFERENCES "Attempts"("id") ON DELETE CASCADE
      )`);
  await progress.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Attempt_exam_id_completed_at_idx" ON "Attempts" ("exam_id", "completed_at")`);
  await progress.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AttemptAnswer_attempt_id_question_id_key" ON "AttemptAnswers" ("attempt_id", "question_id")`);
}
