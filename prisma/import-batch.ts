import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const questions = [
  {
    topic: "Implement generative AI and agentic solutions",
    prompt: "You have a Microsoft Foundry project that contains a customer support agent. The agent calls an internal knowledge API tool before generating responses.\n\nUsers report the following issues:\n- Some requests take more than 15 seconds to complete.\n- Some responses are incorrect, even when the knowledge API returns the expected data.\n\nYou need to inspect individual agent runs to view the ordered sequence of large language model (LLM) calls, tool invocations, and timing information.\n\nWhich observability capability should you use?",
    explanation: "Tracing records individual agent runs, including the ordered calls, tool invocations, and timing data.",
    answers: ["token usage", "safety metrics", "tracing", "monitoring"], correct: 2
  },
  {
    topic: "Implement text analysis solutions",
    prompt: "You have a Microsoft Foundry project that contains an agent. The agent uses Azure Speech in Foundry Tools.\n\nYou fine-tune a baseline speech to text model for the en-us locale and publish the model.\n\nThe agent calls the Speech to text REST API and returns an error message indicating that the project ID is invalid.\n\nYou need to set the project property to the correct ID.\n\nTo what should you set the project property?",
    explanation: "A deployed custom speech model is identified by its custom speech project ID.",
    answers: ["the custom speech endpoint URL", "the project URL", "the project ID", "the custom speech project ID"], correct: 3
  },
  {
    topic: "Implement generative AI and agentic solutions",
    prompt: "You are creating an agent workflow in a Microsoft Foundry project to support natural voice interactions.\n\nThe agent must receive continuous audio input, convert the input into text for reasoning, and then return spoken responses to a user. The workflow must meet the following requirements:\n- Support turn-taking dynamics, where the agent begins to generate speech output before the user finishes speaking.\n- Operate with low latency to maintain a conversational experience.\n\nYou need to enable both speech to text and text to speech in a real-time agent interaction.\n\nWhat should you do?",
    explanation: "Real-time speech to text and text to speech support low-latency, turn-taking voice interactions.",
    answers: ["Use an embeddings model to encode the audio, and then decode the audio into text and speech.", "Use batch transcription to convert the audio input and return text responses from the agent.", "Use speech translation to convert the audio into another language and return the translated text.", "Use real-time speech to text for incoming audio and text to speech for agent responses."], correct: 3
  },
  {
    topic: "Implement text analysis solutions",
    prompt: "You have an Azure Speech in Foundry Tools resource that hosts a custom speech to text model deployed to a custom endpoint. An agent uses the endpoint to perform real-time speech recognition.\n\nYou are approaching the expiration date of the custom speech to text model.\n\nWhat is the expected behavior when the model expires?",
    explanation: "When a custom speech model expires, speech recognition falls back to the most recent base model for the same locale.",
    answers: ["Speech recognition requests will fall back to the most recent base model for the same locale.", "Speech recognition requests will continue to use the expired custom model until the model is removed manually.", "Speech recognition requests will return a 4xx error until a new custom model is deployed.", "The custom model will be deleted automatically when the model expires."], correct: 0
  },
  {
    topic: "Implement generative AI and agentic solutions",
    prompt: "You have a Microsoft Foundry project that contains an agent. The agent generates summaries from retrieved policy documents.\n\nUsers report that some responses omit required regulatory clauses, even when the clauses are present in the retrieved content.\n\nYou need to improve response completeness.\n\nSolution: You run an evaluation flow that scores responses for completeness and blocks responses that fall below a defined threshold.\n\nDoes this meet the goal?",
    explanation: "No. Scoring and blocking incomplete responses detects the issue but does not improve the completeness of generated responses.",
    answers: ["Yes", "No"], correct: 1
  },
  {
    topic: "Implement generative AI and agentic solutions",
    prompt: "You have a web app named App1 that sends requests to a multimodal chat model deployment in a Microsoft Foundry project. User messages can contain both text and images. Currently, App1 includes image URLs as plain text inside the message content, so the model cannot recognize them as images. You need to send the message as a structured array that includes both the text portion and the image reference.",
    explanation: "A multimodal user message must use a content array with separate text and image_url items.",
    answers: ["Add the image URL to request metadata.", "Set the user message content array to include items with type: text and type: image_url.", "Place the image URL inside the system message.", "Include base64 data directly inside the content string."], correct: 1
  }
];

async function main(): Promise<void> {
  const certification = await prisma.certification.findFirst();
  if (!certification) throw new Error("The certification must exist before importing questions.");

  for (const source of questions) {
    const existing = await prisma.question.findFirst({ where: { prompt: source.prompt } });
    if (existing) continue;

    const topic = await prisma.topic.upsert({
      where: { certificationId_name: { certificationId: certification.id, name: source.topic } },
      update: {},
      create: { certificationId: certification.id, name: source.topic }
    });

    await prisma.question.create({
      data: {
        prompt: source.prompt,
        type: "single_choice",
        difficulty: "intermediate",
        explanation: source.explanation,
        status: "published",
        answers: { create: source.answers.map((text, index) => ({ text, isCorrect: index === source.correct, order: index + 1 })) },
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
