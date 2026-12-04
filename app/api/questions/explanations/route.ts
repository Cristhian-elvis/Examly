import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request): Promise<NextResponse> {
  const rawIds = new URL(request.url).searchParams.get("ids") ?? "";
  const ids = [...new Set(rawIds.split(",").map(Number).filter(Number.isInteger))];
  if (!ids.length) return NextResponse.json({ explanations: {} });

  const questions = await prisma.question.findMany({
    where: { id: { in: ids } },
    select: { id: true, explanation: true },
  });
  return NextResponse.json({
    explanations: Object.fromEntries(questions.map((question) => [question.id, question.explanation])),
  });
}
