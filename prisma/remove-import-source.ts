import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const sourceName = "Plan and manage an Azure AI solution";

async function main(): Promise<void> {
  const certification = await prisma.certification.findUnique({
    where: { provider_code_version: { provider: "Microsoft", code: "AI-103", version: "2026" } },
    select: { id: true }
  });
  if (!certification) throw new Error("Certification Microsoft AI-103 (2026) does not exist.");

  const source = await prisma.source.findUnique({
    where: { certificationId_name: { certificationId: certification.id, name: sourceName } },
    select: { id: true, _count: { select: { questions: true } } }
  });
  if (!source) {
    console.log("The import source does not exist.");
    return;
  }

  if (process.argv[2] !== "--apply") {
    console.log(`Source contains ${source._count.questions} questions. Run with --apply to unlink them and delete the source.`);
    return;
  }

  await prisma.$transaction([
    prisma.question.updateMany({ where: { sourceId: source.id }, data: { sourceId: null } }),
    prisma.source.delete({ where: { id: source.id } })
  ]);
  console.log(`Unlinked ${source._count.questions} questions and deleted the import source.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async (): Promise<void> => prisma.$disconnect());
