import { PrismaClient } from "@prisma/client";

const globalForProgress = globalThis as unknown as { progress?: PrismaClient };

export const progress = globalForProgress.progress ?? new PrismaClient({
  datasources: { db: { url: "file:./progress.db" } }
});

if (process.env.NODE_ENV !== "production") globalForProgress.progress = progress;

export async function ensureProgressDatabase(): Promise<void> {
  await progress.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "Attempt" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "exam_id" INTEGER NOT NULL,
        "mode" TEXT NOT NULL,
        "started_at" TEXT NOT NULL,
        "completed_at" TEXT NOT NULL,
        "duration_seconds" INTEGER NOT NULL,
        "total_questions" INTEGER NOT NULL,
        "correct_answers" INTEGER NOT NULL,
        "score_percent" INTEGER NOT NULL
      )`);
  await progress.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS "AttemptAnswer" (
        "id" INTEGER PRIMARY KEY AUTOINCREMENT,
        "attempt_id" INTEGER NOT NULL,
        "question_id" INTEGER NOT NULL,
        "selected_answer_ids" TEXT NOT NULL,
        "is_correct" INTEGER NOT NULL,
        "answered_at" TEXT,
        FOREIGN KEY ("attempt_id") REFERENCES "Attempt"("id") ON DELETE CASCADE
      )`);
  await progress.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "Attempt_exam_id_completed_at_idx" ON "Attempt" ("exam_id", "completed_at")`);
  await progress.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "AttemptAnswer_attempt_id_question_id_key" ON "AttemptAnswer" ("attempt_id", "question_id")`);
}
