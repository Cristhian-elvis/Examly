import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const prompt = `In Microsoft Foundry, you use the Chat playground with the GPT-35 Turbo model. You have a prompt that contains the following code.

\`\`\`javascript
function F(n) {
  var f = [0, 1];
  for (var i = 2; i < n; i++) {
    f[i] = f[i-1] + f[i-2];
  }
  return f;
}
\`\`\`

You need the model to create an explanation of the code. The solution must minimize costs. What should you do?`;

async function main(): Promise<void> {
  if (await prisma.question.findFirst({ where: { prompt } })) return;
  const certification = await prisma.certification.findFirst();
  if (!certification) throw new Error("The certification must exist before importing a question.");
  const topic = await prisma.topic.upsert({ where: { certificationId_name: { certificationId: certification.id, name: "Implement generative AI and agentic solutions" } }, update: {}, create: { certificationId: certification.id, name: "Implement generative AI and agentic solutions" } });
  await prisma.question.create({ data: {
    prompt, type: "single_choice", difficulty: "intermediate", status: "published",
    explanation: "Adding a concise instruction as a code comment asks the existing, lower-cost model to explain the function without changing models or increasing output randomness.",
    answers: { create: [
      { text: "Add function F (explanation) to the prompt.", isCorrect: false, order: 1 },
      { text: "Change the model to GPT-4 32k.", isCorrect: false, order: 2 },
      { text: "Add // what does function F do? to the prompt.", isCorrect: true, order: 3 },
      { text: "Set the temperature parameter to 1.", isCorrect: false, order: 4 }
    ] },
    certifications: { create: { certificationId: certification.id } }, topics: { create: { topicId: topic.id } }
  }});
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async (): Promise<void> => { await prisma.$disconnect(); });
