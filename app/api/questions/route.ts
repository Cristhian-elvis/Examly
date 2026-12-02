import { NextResponse } from "next/server";
import { getPublishedQuestions } from "@/features/questions/server/get-published-questions";

export async function GET(request: Request): Promise<NextResponse> {
  const examId = Number(new URL(request.url).searchParams.get("examId"));
  if (!Number.isInteger(examId)) return NextResponse.json({ questions: [] });
  const questions = await getPublishedQuestions(examId);

  return NextResponse.json({
    questions: questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      type: question.type,
      skill: question.topics[0]?.topic.name ?? "General",
      explanation: question.explanation,
      answers: question.answers.map((answer) => ({
        id: answer.id,
        text: answer.text,
        isCorrect: answer.isCorrect
      }))
    }))
  });
}
