import type { StartAttemptRequest } from "@/features/attempts/types";
import type { Question } from "@/features/questions/types";
import { prisma } from "@/lib/prisma";
import { ensureProgressDatabase, progress } from "@/lib/progress";

function random<T>(items: T[]): T[] { return [...items].sort(() => Math.random() - .5); }

export async function startAttempt(input: StartAttemptRequest): Promise<{ id: number; questions: Question[] }> {
  const certification = await prisma.certification.findUnique({ where: { id: input.certificationId }, include: { topics: true } });
  if (!certification) throw new Error("The certification does not exist.");
  if (input.sourceId !== null && !await prisma.source.findFirst({ where: { id: input.sourceId, certificationId: certification.id } })) throw new Error("The source does not belong to this certification.");
  const total = certification.bankQuestionCount;
  const rules = await Promise.all(certification.topics.map(async (topic) => {
    if (topic.minQuestionPercent === null || topic.maxQuestionPercent === null) throw new Error(`Topic '${topic.name}' needs percentage ranges.`);
    const where = { status: "published", certificationId: certification.id, ...(input.sourceId === null ? {} : { sourceId: input.sourceId }), topics: { some: { topicId: topic.id } } };
    return { topic, where, min: Math.ceil(total * topic.minQuestionPercent / 100), max: Math.min(Math.floor(total * topic.maxQuestionPercent / 100), await prisma.question.count({ where })) };
  }));
  const min = rules.reduce((sum, rule) => sum + rule.min, 0), max = rules.reduce((sum, rule) => sum + rule.max, 0);
  if (min > total || max < total) throw new Error("Not enough questions in this bank to satisfy the topic ranges.");
  const counts = new Map(rules.map((rule) => [rule.topic.id, rule.min])); for (let remaining = total - min; remaining > 0; remaining -= 1) { const candidates = rules.filter((rule) => (counts.get(rule.topic.id) ?? 0) < rule.max); const rule = candidates[Math.floor(Math.random() * candidates.length)]; if (!rule) throw new Error("Unable to distribute questions."); counts.set(rule.topic.id, (counts.get(rule.topic.id) ?? 0) + 1); }
  const groups = await Promise.all(rules.map(async (rule) => random(await prisma.question.findMany({ where: rule.where, include: { answers: { orderBy: { order: "asc" } }, topics: { include: { topic: true }, take: 1 } } })).slice(0, counts.get(rule.topic.id) ?? 0).map((question) => ({ id: question.id, prompt: question.prompt, type: question.type, skill: question.topics[0]?.topic.name ?? "General", explanation: question.explanation, answers: question.answers }))));
  const questions = random(groups.flat());
  await ensureProgressDatabase(); const now = new Date().toISOString();
  return progress.$transaction(async (tx) => { await tx.$executeRaw`INSERT INTO "Attempts" ("certification_id", "source_id", "mode", "started_at", "completed_at", "status", "duration_seconds", "total_questions", "correct_answers", "score_percent") VALUES (${certification.id}, ${input.sourceId}, ${input.mode}, ${now}, ${now}, ${"in_progress"}, ${0}, ${questions.length}, ${0}, ${0})`; const rows = await tx.$queryRaw<Array<{ id: bigint }>>`SELECT last_insert_rowid() AS id`; const id = Number(rows[0]?.id); await Promise.all(questions.map((question, index) => tx.$executeRaw`INSERT INTO "AttemptQuestions" ("attempt_id", "question_id", "order", "question_snapshot") VALUES (${id}, ${question.id}, ${index + 1}, ${JSON.stringify(question)})`)); return { id, questions }; });
}
