import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const prisma = new PrismaClient();

interface AnswerInput {
  text: string;
  isCorrect: boolean;
  order: number;
}

interface QuestionInput {
  prompt: string;
  type: "single_choice" | "multiple_choice";
  difficulty: string;
  explanation: string;
  status: string;
  topics: Array<{ name: string }>;
  answers: AnswerInput[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function validateQuestions(value: unknown): QuestionInput[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error("The JSON root must be a non-empty array of questions.");

  return value.map((item, questionIndex) => {
    if (!isRecord(item) || !Array.isArray(item.topics) || !Array.isArray(item.answers)) {
      throw new Error(`Question ${questionIndex + 1} has an invalid structure.`);
    }

    const { prompt, type, difficulty, explanation, status } = item;
    if (
      typeof prompt !== "string" ||
      (type !== "single_choice" && type !== "multiple_choice") ||
      typeof difficulty !== "string" ||
      typeof explanation !== "string" ||
      typeof status !== "string" ||
      item.topics.length !== 1 ||
      item.answers.length < 2
    ) {
      throw new Error(`Question ${questionIndex + 1} does not meet the import requirements.`);
    }

    const topics = item.topics.map((topic) => {
      if (!isRecord(topic) || typeof topic.name !== "string") {
        throw new Error(`Question ${questionIndex + 1} has an invalid topic.`);
      }
      return { name: topic.name };
    });
    const answers = item.answers.map((answer) => {
      if (
        !isRecord(answer) ||
        typeof answer.text !== "string" ||
        typeof answer.isCorrect !== "boolean" ||
        typeof answer.order !== "number" ||
        !Number.isInteger(answer.order) ||
        answer.order < 1
      ) {
        throw new Error(`Question ${questionIndex + 1} has an invalid answer.`);
      }
      return { text: answer.text, isCorrect: answer.isCorrect, order: answer.order };
    });
    if (!answers.some((answer) => answer.isCorrect) || new Set(answers.map((answer) => answer.order)).size !== answers.length) {
      throw new Error(`Question ${questionIndex + 1} needs a correct answer and unique answer orders.`);
    }

    return { prompt, type, difficulty, explanation, status, topics, answers };
  });
}

async function main(): Promise<void> {
  const inputPath = process.argv[2];
  if (!inputPath) throw new Error("Usage: tsx prisma/import-question-bank.ts <questions.json>");

  const questions = validateQuestions(JSON.parse(await readFile(resolve(inputPath), "utf8")));
  const certification = await prisma.certification.findUnique({
    where: { provider_code_version: { provider: "Microsoft", code: "AI-103", version: "2026" } }
  });
  if (!certification) throw new Error("Certification Microsoft AI-103 (2026) does not exist.");

  const topicNames = [...new Set(questions.flatMap((question) => question.topics.map((topic) => topic.name)))];
  const topics = await prisma.topic.findMany({
    where: { certificationId: certification.id, name: { in: topicNames } },
    select: { id: true, name: true }
  });
  if (topics.length !== topicNames.length) {
    const foundTopics = new Set(topics.map((topic) => topic.name));
    throw new Error(`Missing topics: ${topicNames.filter((name) => !foundTopics.has(name)).join(", ")}`);
  }
  const topicIds = new Map(topics.map((topic) => [topic.name, topic.id]));

  const existingQuestions = await prisma.question.findMany({
    where: { prompt: { in: questions.map((question) => question.prompt) } },
    select: { prompt: true }
  });
  const existingPrompts = new Set(existingQuestions.map((question) => question.prompt));

  const result = await prisma.$transaction(async (tx) => {
    const source = await tx.source.upsert({
      where: { certificationId_name: { certificationId: certification.id, name: "Plan and manage an Azure AI solution" } },
      update: {},
      create: { certificationId: certification.id, name: "Plan and manage an Azure AI solution" }
    });
    let imported = 0;
    for (const question of questions) {
      if (existingPrompts.has(question.prompt)) continue;
      const topicName = question.topics[0]?.name;
      const topicId = topicName ? topicIds.get(topicName) : undefined;
      if (!topicId) throw new Error("Validated topic could not be resolved.");
      await tx.question.create({
        data: {
          prompt: question.prompt,
          type: question.type,
          difficulty: question.difficulty,
          explanation: question.explanation,
          status: question.status,
          certificationId: certification.id,
          sourceId: source.id,
          answers: { create: question.answers },
          topics: { create: { topicId } }
        }
      });
      imported += 1;
    }
    return { imported, skipped: questions.length - imported };
  });

  console.log(`Imported ${result.imported} questions; skipped ${result.skipped} existing questions.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async (): Promise<void> => prisma.$disconnect());
