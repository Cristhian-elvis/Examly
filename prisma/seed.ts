import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await prisma.mediaResource.deleteMany();
  await prisma.questionTopic.deleteMany();
  await prisma.questionCertification.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.question.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.certification.deleteMany();

  const certification = await prisma.certification.create({
    data: {
      name: "Designing and Implementing a Microsoft Azure AI Solution",
      provider: "Microsoft",
      code: "AI-102",
      version: "2026",
      topics: { create: { name: "Plan and manage an Azure AI solution" } }
    },
    include: { topics: true }
  });
  const topic = certification.topics[0];
  if (!topic) throw new Error("The sample topic was not created.");

  const questions = [{
    prompt: "You have a multimodal AI generative model that accepts image uploads and uses extracted image text to generate responses.\n\nYou discover that users can upload unsafe images and embed hidden instructions into images to manipulate the model.\n\nYou need to implement controls to mitigate the risk.\n\nSolution: You configure image moderation to block unsafe content before processing the images.\n\nDoes this meet the goal?",
    explanation: "No. Image moderation addresses unsafe content, but it does not mitigate hidden instructions embedded in images.",
    answers: [
      { text: "Yes", isCorrect: false },
      { text: "No", isCorrect: true }
    ]
  }];

  for (const question of questions) {
    await prisma.question.create({
      data: {
        prompt: question.prompt,
        type: "single_choice",
        difficulty: "intermediate",
        explanation: question.explanation,
        status: "published",
        answers: { create: question.answers.map((answer, index) => ({ ...answer, order: index + 1 })) },
        certifications: { create: { certificationId: certification.id } },
        topics: { create: { topicId: topic.id } }
      }
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async (): Promise<void> => {
    await prisma.$disconnect();
  });
