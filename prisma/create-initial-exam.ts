import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const certification = await prisma.certification.findFirst();
  if (!certification) throw new Error("Missing certification.");

  const source = await prisma.source.upsert({
    where: { type_name: { type: "external", name: "External question bank" } },
    update: {},
    create: { type: "external", name: "External question bank" }
  });
  const exam = await prisma.exam.upsert({
    where: { sourceId_title: { sourceId: source.id, title: "Imported practice questions" } },
    update: {},
    create: {
      sourceId: source.id,
      certificationId: certification.id,
      title: "Imported practice questions",
      description: "Questions imported from an external question bank."
    }
  });
  const questions = await prisma.question.findMany({ orderBy: { id: "asc" } });
  await Promise.all(questions.map((question, index) => prisma.examQuestion.upsert({
    where: { examId_questionId: { examId: exam.id, questionId: question.id } },
    update: { order: index + 1 },
    create: { examId: exam.id, questionId: question.id, order: index + 1 }
  })));
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async (): Promise<void> => { await prisma.$disconnect(); });
