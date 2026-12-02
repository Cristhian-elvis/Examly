import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const prompt = "You have a Microsoft Foundry project that contains an agent.\n\nThe knowledge source for the agent is a set of scanned PDF troubleshooting guides stored in Azure Blob Storage. The guide pages contain two-column layouts and tables.\n\nYou use Azure Content Understanding in Foundry Tools to process the PDFs.\n\nYou plan to ingest the processed content into an index for Retrieval Augmented Generation (RAG) and store extracted fields for downstream automation.\n\nStakeholders must be able to verify where each extracted field value came from in the original PDF and route low-reliability extractions for manual review.\n\nYou need to ensure that the Content Understanding document analyzer output includes a per-field confidence score and source grounding locations within the source document.\n\nWhat should you do?";

async function main(): Promise<void> {
  const existing = await prisma.question.findFirst({ where: { prompt } });
  if (existing) return;

  const certification = await prisma.certification.findFirst();
  if (!certification) throw new Error("The certification must exist before importing a question.");
  const topic = await prisma.topic.upsert({
    where: {
      certificationId_name: {
        certificationId: certification.id,
        name: "Implement information extraction solutions"
      }
    },
    update: {},
    create: {
      certificationId: certification.id,
      name: "Implement information extraction solutions"
    }
  });

  await prisma.question.create({
    data: {
      prompt,
      type: "single_choice",
      difficulty: "intermediate",
      explanation: "Enable estimateFieldSourceAndConfidence to return field-level confidence scores and source grounding locations.",
      status: "published",
      answers: {
        create: [
          { text: "Enable estimateFieldSourceAndConfidence.", isCorrect: true, order: 1 },
          { text: "Configure the analyzer to use generative extraction for all fields.", isCorrect: false, order: 2 },
          { text: "Set enableSegment to true.", isCorrect: false, order: 3 },
          { text: "Provide labeled samples.", isCorrect: false, order: 4 }
        ]
      },
      certifications: { create: { certificationId: certification.id } },
      topics: { create: { topicId: topic.id } }
    }
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async (): Promise<void> => {
    await prisma.$disconnect();
  });
