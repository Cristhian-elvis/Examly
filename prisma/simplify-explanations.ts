import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const tailoredExplanations: Readonly<Record<number, string>> = {
  11: "When a custom speech-to-text model expires, the custom endpoint automatically falls back to the most recent base model for the same locale. This preserves speech recognition availability, although the custom model's specialized accuracy is no longer applied.",
  53: "This setting forces the agent to use Bing Grounding, so that run retrieves public internet information rather than the private Azure AI Search index.",
  54: "No. Prompt shields for user prompts evaluate instructions entered directly by a user. They do not protect the model from hidden instructions extracted from uploaded images, and they do not moderate unsafe image content.",
  55: "Mask inpainting applies edits only within the supplied mask while using the input image to preserve the surrounding lighting and visual style. It is the built-in editing workflow designed for removing a selected background object.",
  56: "Real-time speech to text processes a continuous audio stream and returns partial results within seconds. This is required for supervisors to review an ongoing call instead of waiting for the call to finish.",
  57: "Advanced data parsing performs OCR and preserves document structure, including tables, headings, and page metadata. That structure enables retrieval of specific table rows across multiple PDF pages.",
  58: "Yes. A reflection pass checks the draft response for required clauses and regenerates it when they are missing. This improves completeness before the application returns the response.",
  59: "Vector search compares embeddings by semantic similarity, so it can retrieve relevant manual content even when a user's wording differs from the indexed text.",
  60: "Azure Content Understanding provides OCR, layout analysis, and structured field extraction for varied document templates. It meets these requirements without training and maintaining a custom model.",
  61: "An Azure AI Search connection centralizes the resource credentials in the Foundry project. Each agent can reuse that connection instead of managing separate credentials.",
};

function extractCorrectExplanation(explanation: string | null): string {
  if (!explanation) return "This option meets the requirements described in the scenario.";
  const match = explanation.match(/^\*\*Correct\*\*\s+\*\*[A-Z]\.\*\*\s*([\s\S]*?)(?:\s+\*\*Incorrect\*\*|$)/);
  return (match?.[1] ?? explanation).trim();
}

function addContext(explanation: string): string {
  if (/^(Yes|No)\./i.test(explanation)) return explanation;
  return `${explanation} This directly addresses the requirement described in the scenario.`;
}

async function main(): Promise<void> {
  const questions = await prisma.question.findMany({ select: { id: true, explanation: true } });
  await prisma.$transaction(questions.map((question) => prisma.question.update({
    where: { id: question.id },
    data: {
      explanation: tailoredExplanations[question.id]
        ?? addContext(extractCorrectExplanation(question.explanation)),
    },
  })));
  console.log(`Updated ${questions.length} explanations.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
