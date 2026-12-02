import { prisma } from "@/lib/prisma";

export async function getPublishedQuestions(examId: number) {
  const examQuestions = await prisma.examQuestion.findMany({
    where: { examId, question: { status: "published" } },
    orderBy: { order: "asc" },
    include: {
      question: { include: { answers: { orderBy: { order: "asc" } }, topics: { include: { topic: true }, take: 1 } } }
    }
  });
  return examQuestions.map(({ question }) => question);
}
