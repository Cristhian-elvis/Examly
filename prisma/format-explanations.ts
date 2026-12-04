import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const capabilityDescriptions: ReadonlyArray<readonly [RegExp, string]> = [
  [/image moderation|image analysis|content safety/i, "It classifies potentially harmful visual content and can enforce severity-based policies."],
  [/prompt shields? for documents/i, "It detects indirect prompt-injection attempts in documents and other third-party content."],
  [/prompt shields? for user prompts|prompt shields?/i, "It detects jailbreak and prompt-injection attempts in instructions supplied directly by a user."],
  [/protected material/i, "It detects protected or copyrighted material; it is not an instruction-safety control."],
  [/bing_grounding|web search/i, "It retrieves current public information from the internet."],
  [/azure ai search|vector search|hybrid search/i, "It retrieves relevant information from an indexed knowledge source."],
  [/azure language|sentiment/i, "It provides natural-language analysis, such as sentiment and key phrase extraction."],
  [/azure vision|image type|image descriptions|object detection/i, "It analyzes image content, including visual categories, objects, and descriptions."],
  [/azure content understanding|prebuilt-layout/i, "It extracts structured document content, including layout, fields, and tables."],
  [/document intelligence/i, "It extracts structured data from documents and forms."],
  [/open.?telemetry/i, "It instruments an application so that telemetry can be exported to an observability backend."],
  [/application insights/i, "It collects and analyzes application telemetry, including requests, dependencies, and exceptions."],
  [/log analytics/i, "It stores and queries logs; it does not instrument an application by itself."],
  [/token usage/i, "It measures model input and output consumption, which is useful for cost analysis."],
  [/tracing/i, "It records the ordered steps of an individual run, including model calls, tools, timings, and failures."],
  [/monitoring|metrics/i, "It provides aggregate health and performance signals rather than an ordered view of one run."],
  [/temperature/i, "It controls output randomness and does not guarantee completeness or required content."],
  [/max_tokens/i, "It limits the maximum output length; increasing it does not ensure that required content is included."],
  [/reflection/i, "It checks a draft response against requirements and can regenerate it when content is missing."],
  [/exponential backoff/i, "It spaces retries after throttling and jitter prevents many clients from retrying at the same time."],
  [/real-time speech|speech to text|text to speech/i, "It supports low-latency speech recognition or synthesis for live interactions."],
  [/batch transcription/i, "It processes completed audio asynchronously and is not intended for live, low-latency interactions."],
  [/embeddings|embedding/i, "It converts content into vectors for similarity search; it does not generate or transcribe content."],
  [/model cascade/i, "It routes requests to models with different cost and capability profiles."],
  [/gpt|large language model|LLM/i, "It generates and reasons over natural-language content."],
  [/dall-e|image generation|inpainting|mask/i, "It generates or edits images, rather than producing text answers or search results."],
  [/whisper/i, "It transcribes speech to text."],
  [/managed identity|entra|rbac/i, "It provides identity-based access control, but must be paired with the required resource permission or connection design."],
  [/serverless/i, "It provides managed real-time inference without hosting the model on your own virtual machines."],
  [/api key|bearer token|header parameter/i, "It defines how an API authenticates requests; it does not necessarily bind the stored connection credential automatically."],
  [/language detection/i, "It identifies the language of text."],
  [/entity recognition/i, "It identifies named entities in text."],
  [/text split|chunk/i, "It divides content into retrieval-sized segments."],
  [/key phrase/i, "It identifies important terms in text."],
  [/pii/i, "It detects personally identifiable information for privacy and compliance controls."],
  [/yes|sí/i, "This would be correct only if the proposed solution met every stated requirement; it does not."],
  [/no/i, "This indicates that the proposed solution does not meet the stated requirements."],
];

const correctRationalesByQuestionId: Readonly<Record<number, string>> = {
  53: "It forces the agent to use Bing Grounding, so that run retrieves public internet information rather than the private Azure AI Search index.",
};

const fullExplanationsByQuestionId: Readonly<Record<number, string>> = {
  53: `**Correct**

**D.** It forces the agent to use Bing Grounding, so that run retrieves public internet information rather than the private Azure AI Search index.

**Incorrect**

**A.** It requires the agent to invoke at least one tool, but it does not select the web-search tool specifically.

**B.** It forces retrieval from the private Azure AI Search index instead of the public internet.

**C.** It allows the agent to choose a tool, so web search is not guaranteed.`,
};

function letter(index: number): string {
  return String.fromCharCode(65 + index);
}

function describeIncorrectAnswer(answer: string): string {
  return capabilityDescriptions.find(([pattern]) => pattern.test(answer))?.[1]
    ?? "It is useful for a different capability, but it does not provide the requirement tested in this scenario.";
}

function formatExplanation(
  explanation: string | null,
  answers: ReadonlyArray<{ text: string; isCorrect: boolean }>,
  questionId: number,
): string {
  if (fullExplanationsByQuestionId[questionId]) return fullExplanationsByQuestionId[questionId];
  if (explanation?.startsWith("**Correct**") && !correctRationalesByQuestionId[questionId]) {
    return explanation.replace(/\n(?=\*\*[A-Z]\.)/g, "\n\n");
  }
  const correct = answers
    .map((answer, index) => ({ answer, index }))
    .filter(({ answer }) => answer.isCorrect);
  const incorrect = answers
    .map((answer, index) => ({ answer, index }))
    .filter(({ answer }) => !answer.isCorrect);
  const correctItems = correct
    .map(({ index }) => `**${letter(index)}.**`)
    .join(" ");
  const rationale = correctRationalesByQuestionId[questionId]
    ?? explanation?.replace(/^(Yes|No)\.\s*/i, "")
    ?? "It meets the requirements in the scenario.";

  return [
    "**Correct**",
    "",
    `${correctItems} ${rationale}`,
    "",
    "**Incorrect**",
    "",
    incorrect.map(({ answer, index }) => `**${letter(index)}.** ${describeIncorrectAnswer(answer.text)} It does not satisfy the scenario's required capability.`).join("\n\n"),
  ].join("\n");
}

async function main(): Promise<void> {
  const questions = await prisma.question.findMany({
    include: { answers: { orderBy: { order: "asc" } } },
  });

  const questionsToUpdate = questions;

  await prisma.$transaction(questionsToUpdate.map((question) => prisma.question.update({
    where: { id: question.id },
    data: { explanation: formatExplanation(question.explanation, question.answers, question.id) },
  })));

  console.log(`Updated ${questionsToUpdate.length} explanations.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
